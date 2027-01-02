//! The name and the icon of the game are drawn once, for the site and the client. This takes them from there.

use std::{env, error::Error, fs, path::Path};

use resvg::{tiny_skia, usvg};

const LOGO: &str = "../web/www/art/logo.ts";
const ICON: &str = "../web/play/src/app/icon.svg";
/// How wide the one on the window is; main.rs knows it as well.
const WINDOW: u32 = 64;

fn main() -> Result<(), Box<dyn Error>> {
    for of in [LOGO, ICON, "src/waking.html", "build.rs"] {
        println!("cargo::rerun-if-changed={of}");
    }
    let out = env::var("OUT_DIR")?;
    let out = Path::new(&out);

    let logo = fs::read_to_string(LOGO)?;
    let logo = logo
        .split('`')
        .nth(1)
        .filter(|l| l.starts_with("<svg"))
        .ok_or("the logo isn't where it was in web/www/art/logo.ts")?;
    let page = fs::read_to_string("src/waking.html")?;
    fs::write(out.join("waking.html"), page.replace("<!-- logo -->", logo))?;

    let icon = usvg::Tree::from_data(&fs::read(ICON)?, &usvg::Options::default(), &usvg::Resolvers::default())?;
    let drawn = |wide: u32| -> Result<Vec<u8>, Box<dyn Error>> {
        let mut on = tiny_skia::Pixmap::new(wide, wide).ok_or("no room for the icon")?;
        let by = wide as f32 / icon.size().width();
        resvg::render(&icon, tiny_skia::Transform::from_scale(by, by), &mut on.as_mut());
        Ok(on
            .pixels()
            .iter()
            .map(|p| p.demultiply())
            .flat_map(|p| [p.red(), p.green(), p.blue(), p.alpha()])
            .collect())
    };
    fs::write(out.join("icon.rgba"), drawn(WINDOW)?)?;
    if env::var("CARGO_CFG_TARGET_OS")? == "windows" {
        let mut all = ico::IconDir::new(ico::ResourceType::Icon);
        for wide in [16, 24, 32, 48, 64, 256] {
            all.add_entry(ico::IconDirEntry::encode(&ico::IconImage::from_rgba_data(wide, wide, drawn(wide)?))?);
        }
        let at = out.join("icon.ico");
        all.write(fs::File::create(&at)?)?;
        let mut about = winresource::WindowsResource::new();
        about.set_icon(at.to_str().ok_or("the path of the icon can't be read")?);
        about
            .set("ProductName", "Exoverse")
            .set("FileDescription", "Exoverse")
            .set("CompanyName", "Flagon, Inc.");
        about.compile()?;
    }
    Ok(())
}
