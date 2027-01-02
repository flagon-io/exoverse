//! Exoverse in a window of its own: the client that a server hands out, as in a browser. Servers are set up elsewhere: docs/desktop.md.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod servers;

use std::{
    env, fs,
    sync::{Arc, Mutex},
};

use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Fullscreen, Icon, WindowBuilder},
};
use wry::{NewWindowResponse, WebContext, WebViewBuilder};

/// Drawn by build.rs.
const ICON: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/icon.rgba"));
const NIGHT: (u8, u8, u8, u8) = (0x17, 0x14, 0x2b, 0xff);

enum Said {
    /// A server answered, or didn't.
    Reached(String, bool),
    /// A page said something, and which one it was.
    Page(String, String),
}

/// The website about the game, which belongs into the browser.
fn site(url: &str) -> bool {
    let at = servers::origin(url);
    matches!(at.as_deref(), Some("https://exoverse.io" | "https://www.exoverse.io"))
}

fn main() {
    if let Err(e) = run() {
        // there is no terminal behind a window that anybody would look at
        rfd::MessageDialog::new()
            .set_level(rfd::MessageLevel::Error)
            .set_title("Exoverse")
            .set_description(e.to_string())
            .show();
        std::process::exit(1);
    }
}

fn run() -> Result<(), Box<dyn std::error::Error>> {
    let home = servers::home()?;
    fs::create_dir_all(&home)?;
    let wanted = Arc::new(Mutex::new(servers::first(&home)?));
    let events = EventLoopBuilder::<Said>::with_user_event().build();
    let window = WindowBuilder::new()
        .with_title("Exoverse")
        .with_inner_size(LogicalSize::new(1440.0, 860.0))
        .with_min_inner_size(LogicalSize::new(640.0, 400.0))
        .with_background_color(NIGHT)
        .with_window_icon(Some(Icon::from_rgba(ICON.to_vec(), 64, 64)?))
        .build(&events)?;

    let mut kept = WebContext::new(Some(home.join("window")));
    let to = events.create_proxy();
    let page = WebViewBuilder::new_with_web_context(&mut kept)
        .with_html(include_str!(concat!(env!("OUT_DIR"), "/waking.html")))
        .with_background_color(NIGHT)
        .with_initialization_script(include_str!("page.js"))
        .with_ipc_handler(move |said| {
            let from = said.uri().to_string();
            let _ = to.send_event(Said::Page(from, said.into_body()));
        })
        // at the door one chooses another server and goes there in this window
        .with_navigation_handler(|url| {
            let leaves = site(&url);
            if leaves {
                let _ = open::that_detached(url);
            }
            !leaves
        })
        .with_new_window_req_handler(|url, _| {
            if servers::origin(&url).is_some() {
                let _ = open::that_detached(url);
            }
            NewWindowResponse::Deny
        })
        .with_devtools(env::var_os("EXOVERSE_DEVTOOLS").is_some());
    #[cfg(windows)]
    let page = {
        use wry::WebViewBuilderExtWindows;
        // the first is what wry says by itself. A game wants the quick one of two graphics chips; to measure on the other one say so
        let more = env::var("EXOVERSE_BROWSER_ARGS").unwrap_or_else(|_| "--force_high_performance_gpu".into());
        page.with_additional_browser_args(format!("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection {more}"))
    };
    #[cfg(not(target_os = "linux"))]
    let page = page.build(&window)?;
    #[cfg(target_os = "linux")]
    let page = {
        use tao::platform::unix::WindowExtUnix;
        use wry::WebViewBuilderExtUnix;
        page.build_gtk(window.default_vbox().ok_or("The window has no room for a page")?)?
    };

    let to = events.create_proxy();
    let knock = move |wanted: &Arc<Mutex<String>>| {
        let to = to.clone();
        servers::knock(wanted, move |at, is| drop(to.send_event(Said::Reached(at, is))));
    };
    knock(&wanted);
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(Said::Reached(at, is)) if wanted.lock().is_ok_and(|w| *w == at) => {
                if is {
                    let _ = page.load_url(&at);
                    return;
                }
                let what = format!("{at} can’t be reached. Trying again");
                let _ = page.evaluate_script(&format!(
                    "document.getElementById('say').textContent = {what:?}; document.getElementById('official').hidden = {}",
                    at == servers::OFFICIAL
                ));
            }
            Event::UserEvent(Said::Page(from, what)) => match what.as_str() {
                "here" => {
                    if let Some(at) = servers::origin(&from) {
                        servers::remember(&home, &at);
                    }
                }
                "official" => {
                    if let Ok(mut w) = wanted.lock() {
                        *w = servers::OFFICIAL.into();
                    }
                    knock(&wanted);
                }
                "fullscreen" => window.set_fullscreen(match window.fullscreen() {
                    Some(_) => None,
                    None => Some(Fullscreen::Borderless(None)),
                }),
                _ => {}
            },
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => *flow = ControlFlow::Exit,
            _ => {}
        }
    })
}

#[cfg(test)]
mod tests {
    use super::site;

    #[test]
    fn the_site_is_not_the_game() {
        assert!(site("https://exoverse.io/docs") && site("https://www.exoverse.io"));
        assert!(!site("https://play.exoverse.io/") && !site("https://a.example/?at=https://exoverse.io/"));
    }
}
