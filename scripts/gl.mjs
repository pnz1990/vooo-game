// Chromium GL flags for the helper scripts: the real GPU on macOS, SwiftShader everywhere else.
export const GPU = process.platform === 'darwin';
export const GL_ARGS = GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
