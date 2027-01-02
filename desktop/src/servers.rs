//! Which server the window opens: the one somebody played on last. They choose another at the door of the game, as in a browser.

use std::{
    env, fs, io,
    net::{TcpStream, ToSocketAddrs},
    path::{Path, PathBuf},
    sync::{Arc, Mutex},
    thread,
    time::Duration,
};

pub const OFFICIAL: &str = "https://play.exoverse.io";

/// Where the app keeps the little that it keeps.
pub fn home() -> io::Result<PathBuf> {
    if let Some(at) = env::var_os("EXOVERSE_HOME") {
        return Ok(at.into());
    }
    let under = |name: &str, more: &str| env::var_os(name).map(|h| Path::new(&h).join(more));
    let base = if cfg!(windows) {
        under("LOCALAPPDATA", "")
    } else if cfg!(target_os = "macos") {
        under("HOME", "Library/Application Support")
    } else {
        under("XDG_DATA_HOME", "").or_else(|| under("HOME", ".local/share"))
    };
    base.map(|b| b.join("Exoverse"))
        .ok_or_else(|| io::Error::other("This computer doesn't say where programs keep things"))
}

/// The one to begin with: EXOVERSE_SERVER, the last one, or the official one.
pub fn first(home: &Path) -> io::Result<String> {
    if let Ok(named) = env::var("EXOVERSE_SERVER") {
        return origin(&named).ok_or_else(|| io::Error::other(format!("EXOVERSE_SERVER: {named:?} is not an address like {OFFICIAL}")));
    }
    let last = fs::read_to_string(home.join("server")).ok();
    Ok(last.and_then(|l| origin(&l)).unwrap_or_else(|| OFFICIAL.into()))
}

/// Begins there the next time.
pub fn remember(home: &Path, origin: &str) {
    let at = home.join("server");
    if fs::read_to_string(&at).is_ok_and(|was| was == origin) {
        return;
    }
    let _ = fs::write(at, origin); // without it one chooses again
}

/// The scheme, host and port of a web address, and nothing after them.
pub fn origin(of: &str) -> Option<String> {
    let (scheme, rest) = of.trim().split_once("://")?;
    let host = rest.split(['/', '?', '#']).next()?;
    let fine = matches!(scheme, "http" | "https") && !host.is_empty() && !host.contains('@');
    fine.then(|| format!("{scheme}://{host}"))
}

fn reached(origin: &str) -> io::Result<()> {
    let (scheme, host) = origin.split_once("://").unwrap_or_default();
    let named = host.rsplit_once(':').is_some_and(|(_, p)| p.parse::<u16>().is_ok());
    let port = if scheme == "https" { 443 } else { 80 };
    let to = if named { host.to_owned() } else { format!("{host}:{port}") };
    let mut last = io::Error::other("it has no address");
    for at in to.to_socket_addrs()? {
        match TcpStream::connect_timeout(&at, Duration::from_secs(4)) {
            Ok(_) => return Ok(()),
            Err(e) => last = e,
        }
    }
    Err(last)
}

/// Tries in a thread of its own until it gets there, or somebody wants another one. `told` hears after each try whether it did.
pub fn knock(wanted: &Arc<Mutex<String>>, told: impl Fn(String, bool) + Send + 'static) {
    let wanted = Arc::clone(wanted);
    let now = move || wanted.lock().map(|w| w.clone()).unwrap_or_default();
    thread::spawn(move || {
        let at = now();
        while at == now() {
            let there = reached(&at).is_ok();
            told(at.clone(), there);
            if there {
                return;
            }
            thread::sleep(Duration::from_secs(2));
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_origin_is_only_who_to_ask() {
        assert_eq!(origin("http://localhost:3000/login?x#y").as_deref(), Some("http://localhost:3000"));
        assert_eq!(origin(" https://play.exoverse.io\n").as_deref(), Some(OFFICIAL));
        for no in ["", "play.exoverse.io", "file:///c:/x", "https://", "https://a@b.example", "about:blank"] {
            assert_eq!(origin(no), None, "{no}");
        }
    }

    #[test]
    fn it_begins_where_one_was_last() {
        let home = env::temp_dir().join(format!("exoverse-test-{}", std::process::id()));
        fs::create_dir_all(&home).unwrap();
        assert_eq!(first(&home).unwrap(), OFFICIAL);
        remember(&home, "http://a.example:3000");
        assert_eq!(first(&home).unwrap(), "http://a.example:3000");
        fs::write(home.join("server"), "nonsense").unwrap();
        assert_eq!(first(&home).unwrap(), OFFICIAL);
        fs::remove_dir_all(&home).unwrap();
    }
}
