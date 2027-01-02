//! A try, not a part of the app: does Steam's overlay show, and take the mouse, when an HTML menu lies over a picture drawn by wgpu?
//! Called "... Vulkan.exe" it draws with Vulkan, else with Direct3D 12. Writes what happens into a .log next to itself.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs::File, io::Write, sync::Arc, time::Instant};

use tao::{
    dpi::{LogicalSize, PhysicalPosition, PhysicalSize},
    event::{ElementState, Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    keyboard::{KeyCode, ModifiersState},
    window::{Window, WindowBuilder},
};
use wry::{Rect, WebViewBuilder};

const SHADER: &str = "
@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> @builtin(position) vec4f {
    let a = f32(i) * 0.01 + f32(v) * 2.0943951;
    return vec4f(cos(a) * 0.45, sin(a) * 0.75, 0.0, 1.0);
}
@fragment fn fs() -> @location(0) vec4f { return vec4f(0.49, 0.92, 0.24, 1.0); }";

struct Picture {
    surface: wgpu::Surface<'static>,
    device: wgpu::Device,
    queue: wgpu::Queue,
    config: wgpu::SurfaceConfiguration,
    pipeline: wgpu::RenderPipeline,
    with: String,
    drawn: u32,
}

impl Picture {
    fn new(window: Arc<Window>, backends: wgpu::Backends) -> Result<Self, Box<dyn std::error::Error>> {
        let size = window.inner_size();
        let instance = wgpu::Instance::new(wgpu::InstanceDescriptor {
            backends,
            ..wgpu::InstanceDescriptor::new_without_display_handle()
        });
        let surface = instance.create_surface(window)?;
        let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
            power_preference: wgpu::PowerPreference::HighPerformance,
            compatible_surface: Some(&surface),
            ..Default::default()
        }))?;
        let (device, queue) = pollster::block_on(adapter.request_device(&wgpu::DeviceDescriptor::default()))?;
        let mut config = surface
            .get_default_config(&adapter, size.width.max(1), size.height.max(1))
            .ok_or("this chip can't draw into a window")?;
        config.present_mode = wgpu::PresentMode::AutoVsync;
        surface.configure(&device, &config);
        let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
            label: None,
            source: wgpu::ShaderSource::Wgsl(SHADER.into()),
        });
        let pipeline = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
            label: None,
            layout: None,
            vertex: wgpu::VertexState {
                module: &module,
                entry_point: Some("vs"),
                buffers: &[],
                compilation_options: Default::default(),
            },
            fragment: Some(wgpu::FragmentState {
                module: &module,
                entry_point: Some("fs"),
                targets: &[Some(config.format.into())],
                compilation_options: Default::default(),
            }),
            primitive: Default::default(),
            depth_stencil: None,
            multisample: Default::default(),
            multiview_mask: None,
            cache: None,
        });
        let info = adapter.get_info();
        let with = format!("{:?}, {}", info.backend, info.name);
        Ok(Self {
            surface,
            device,
            queue,
            config,
            pipeline,
            with,
            drawn: 0,
        })
    }

    fn resize(&mut self, size: PhysicalSize<u32>) {
        if size.width > 0 && size.height > 0 {
            (self.config.width, self.config.height) = (size.width, size.height);
            self.surface.configure(&self.device, &self.config);
        }
    }

    /// Waits for the screen, as a game does.
    fn draw(&mut self) {
        use wgpu::CurrentSurfaceTexture::{Outdated, Suboptimal, Success};
        let frame = match self.surface.get_current_texture() {
            Success(f) | Suboptimal(f) => f,
            Outdated => return self.surface.configure(&self.device, &self.config),
            _ => return std::thread::sleep(std::time::Duration::from_millis(16)),
        };
        let view = frame.texture.create_view(&Default::default());
        let mut all = self.device.create_command_encoder(&Default::default());
        {
            let mut pass = all.begin_render_pass(&wgpu::RenderPassDescriptor {
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &view,
                    depth_slice: None,
                    resolve_target: None,
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(wgpu::Color {
                            r: 0.02,
                            g: 0.1,
                            b: 0.35,
                            a: 1.0,
                        }),
                        store: wgpu::StoreOp::Store,
                    },
                })],
                ..Default::default()
            });
            pass.set_pipeline(&self.pipeline);
            pass.draw(0..3, self.drawn..self.drawn + 1);
        }
        self.queue.submit([all.finish()]);
        self.queue.present(frame);
        self.drawn = self.drawn.wrapping_add(1) % 1_000_000;
    }
}

/// Steam puts a library of its own into every game that it starts.
fn hooked() -> bool {
    let name: Vec<u16> = "GameOverlayRenderer64.dll\0".encode_utf16().collect();
    // SAFETY: the name ends with a zero and outlives the call
    unsafe { !windows_sys::Win32::System::LibraryLoader::GetModuleHandleW(name.as_ptr()).is_null() }
}

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let own = std::env::current_exe()?;
    let vulkan = own.file_stem().is_some_and(|n| n.to_string_lossy().contains("Vulkan"));
    let mut log = File::create(own.with_extension("log"))?;
    let began = Instant::now();

    let events = EventLoopBuilder::<String>::with_user_event().build();
    let window = Arc::new(
        WindowBuilder::new()
            .with_title("Overlay test")
            .with_inner_size(LogicalSize::new(1280.0, 760.0))
            .build(&events)?,
    );
    let mut picture = Picture::new(window.clone(), if vulkan { wgpu::Backends::VULKAN } else { wgpu::Backends::DX12 })?;
    let to = events.create_proxy();
    let page = WebViewBuilder::new()
        .with_transparent(true)
        .with_html(include_str!("menu.html"))
        .with_ipc_handler(move |said| drop(to.send_event(said.into_body())))
        .build_as_child(&*window)?;

    let (mut mode, mut keys) = (2, ModifiersState::empty());
    let (mut in_menu, mut in_game, mut tabs_menu, mut tabs_game) = (0, 0, 0, 0);
    let (mut at, mut second, mut fps, mut before) = ("?", Instant::now(), 0, 0);
    let mut told = String::new();
    events.run(move |event, _, flow| {
        *flow = ControlFlow::Poll;
        let mut wanted = None;
        match event {
            Event::UserEvent(said) => match said.as_str() {
                "ready" => wanted = Some(mode),
                "click" => in_menu += 1,
                "tab" => tabs_menu += 1,
                "focus" => at = "menu",
                other => wanted = other.strip_prefix("mode ").and_then(|m| m.parse().ok()),
            },
            Event::WindowEvent { event, .. } => match event {
                WindowEvent::CloseRequested => *flow = ControlFlow::Exit,
                WindowEvent::Resized(size) => {
                    picture.resize(size);
                    wanted = Some(mode);
                }
                WindowEvent::Focused(true) => at = "game",
                WindowEvent::ModifiersChanged(now) => keys = now,
                WindowEvent::MouseInput { state: ElementState::Pressed, .. } => {
                    in_game += 1;
                    window.set_focus();
                }
                WindowEvent::KeyboardInput { event, .. } if event.state == ElementState::Pressed => match event.physical_key {
                    KeyCode::Tab if keys.shift_key() => tabs_game += 1,
                    KeyCode::Digit1 => wanted = Some(1),
                    KeyCode::Digit2 => wanted = Some(2),
                    KeyCode::Digit3 => wanted = Some(3),
                    _ => {}
                },
                _ => {}
            },
            Event::MainEventsCleared => picture.draw(),
            _ => {}
        }
        if let Some(m) = wanted {
            mode = m;
            let (all, scale) = (window.inner_size(), window.scale_factor());
            let part = PhysicalSize::new((460.0 * scale) as u32, (470.0 * scale) as u32);
            let (size, from) = if mode == 3 { (all, 0) } else { (part, (60.0 * scale) as i32) };
            let _ = page.set_bounds(Rect { position: PhysicalPosition::new(from, from).into(), size: size.into() });
            let _ = page.set_visible(mode != 1);
            if mode == 1 {
                let _ = page.focus_parent();
            }
        }
        if second.elapsed().as_secs_f32() >= 1.0 {
            fps = ((picture.drawn - before.min(picture.drawn)) as f32 / second.elapsed().as_secs_f32()).round() as u32;
            (second, before) = (Instant::now(), picture.drawn);
        }
        let now = format!(
            "Steam's overlay is loaded: {}\nKeyboard was last given to: {at}\nClicks: menu {in_menu}, game {in_game}\nShift+Tab that Steam didn't take: menu {tabs_menu}, game {tabs_game}",
            if hooked() { "yes" } else { "no" }
        );
        let all = format!("mode {mode}\n{now}");
        if all != told || wanted.is_some() {
            let _ = writeln!(log, "{:.1}s {} | {}", began.elapsed().as_secs_f32(), picture.with, all.replace('\n', " | "));
            let _ = page.evaluate_script(&format!("show({mode}, {:?})", format!("{}\n{now}", picture.with)));
            window.set_title(&format!("Overlay test, mode {mode} (keys 1, 2, 3) | {} | Steam: {}", picture.with, if hooked() { "yes" } else { "no" }));
            told = all;
        }
        if fps > 0 {
            let _ = writeln!(log, "{:.1}s {fps} pictures a second", began.elapsed().as_secs_f32());
            fps = 0;
        }
    })
}
