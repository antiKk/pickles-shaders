// Name: ChromaGrid
// Author: antiKk
// Version: 2

// Similar goal to the RetroArch 'lcd3x' shader by Gigaherz
// Uses a scanline alignment akin to my LCD Grid shader
// based on the 'lcd1x' shader by jdgleaver
// RGB subpixels centred within each native pixel
// Native-resolution pixel snapping for sharp scaling
// Optimised native-coordinate reuse and RGB wave generation

#pragma parameter brighten_scanlines "Brighten Scanlines" 16.00 1.00 32.00 0.50
#pragma parameter brighten_lcd "Brighten LCD" 4.00 1.00 12.00 0.10

uniform float brighten_scanlines;
uniform float brighten_lcd;

void main() {
    const float TAU = 6.283185307179586;
    const vec2 SUBPIXEL_RG = vec2(1.0 / 6.0, 0.5);

    // Shared native-resolution coordinates
    vec2 n = max(u_native_resolution, vec2(1.0));
    vec2 p = v_uv * n;
    vec2 cell = floor(p);
    vec2 f = p - cell;

    // Native pixel snapping with edge protection
    vec2 half_px = 0.5 / n;
    vec2 uv = clamp(
        (cell + 0.5) / n,
        half_px,
        1.0 - half_px
    );

    // Sample the native pixel
    vec3 colour = texture2D(u_tex, uv).rgb;

    // Vertical scanline modulation
    float yfactor =
        (brighten_scanlines + sin(TAU * (f.y - 0.25))) /
        (brighten_scanlines + 1.0);

    // Calculate two RGB waveforms and reconstruct the third
    vec2 rg = cos(TAU * (f.x - SUBPIXEL_RG));
    vec3 wave = vec3(rg, -(rg.x + rg.y));

    // Horizontal subpixel modulation
    vec3 xfactors =
        (brighten_lcd + wave) /
        (brighten_lcd + 1.0);

    gl_FragColor = vec4(yfactor * xfactors * colour, 1.0);
}
