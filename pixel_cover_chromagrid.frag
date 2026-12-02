
// Name: Pixel Cover ChromaGrid
// Author: antiKk
// Version: 2
//
// Single-pass combination of:
//   - Pixel Cover Interpolation (v3)
//   - ChromaGrid (v2)
//
// Pixel Cover Interpolation:
// Uses pixel coverage to reduce uneven pixel widths when scaling
// to non-integer resolutions. A single bilinear sample is used
// to blend neighbouring texels.
//
// ChromaGrid:
// Similar goal to the RetroArch 'lcd3x' shader by Gigaherz
// Uses a scanline alignment akin to the LCD1x shader
// RGB subpixels centred within each native pixel
// Native-resolution pixel snapping for sharp scaling
// Optimised native-coordinate reuse and RGB wave generation
//
// REQUIRES LINEAR texture filtering.

#pragma parameter softness           "Interpolation Softness" 0.25  0.00 1.00 0.05
#pragma parameter shape              "Edge Sharpness"         0.50  0.00 1.00 0.05
#pragma parameter brighten_scanlines "Brighten Scanlines"    16.00  1.00 32.00 0.50
#pragma parameter brighten_lcd       "Brighten LCD"           4.00  1.00 12.00 0.10

// Use the quintic curve instead of smoothstep.
#define USE_QUINTIC

uniform float softness;
uniform float shape;
uniform float brighten_scanlines;
uniform float brighten_lcd;

void main() {
    // -------------------------------------------------
    // 1. Pixel Cover interpolation
    // -------------------------------------------------

    vec2 n = max(u_native_resolution, vec2(1.0));
    vec2 out_res = max(u_resolution, vec2(1.0));

    // Box width in source texels, per axis.
    // min() keeps downscaling safe (falls back to bilinear).
    vec2 d = min(mix(n / out_res, vec2(1.0), softness), vec2(1.0));

    vec2 p = v_uv * n;
    vec2 a = p - 0.5 * d;
    vec2 k = floor(p + 0.5 * d);

    // Fraction of the box covered by the previous texel.
    vec2 wl = clamp((k - a) / d, 0.0, 1.0);

    // Reshape the transition.
#ifdef USE_QUINTIC
    vec2 s = wl * wl * wl * (wl * (wl * 6.0 - 15.0) + 10.0);
#else
    vec2 s = wl * wl * (3.0 - 2.0 * wl);
#endif
    wl = mix(wl, s, shape);

    vec2 half_px = 0.5 / n;
    vec2 uv = clamp(
        (k + 0.5 - wl) / n,
        half_px,
        1.0 - half_px
    );

    vec3 colour = texture2D(u_tex, uv).rgb;

    // -------------------------------------------------
    // 2. ChromaGrid V2
    // -------------------------------------------------

    const float TAU = 6.283185307179586;
    const vec2 SUBPIXEL_RG = vec2(1.0 / 6.0, 0.5);

    // Reuse native coordinates from Pixel Cover.
    vec2 f = fract(p);

    // Vertical scanline modulation.
    float yfactor =
        (brighten_scanlines + sin(TAU * (f.y - 0.25))) /
        (brighten_scanlines + 1.0);

    // Calculate two RGB waveforms and reconstruct the third.
    vec2 rg = cos(TAU * (f.x - SUBPIXEL_RG));
    vec3 wave = vec3(rg, -(rg.x + rg.y));

    // Horizontal subpixel modulation.
    vec3 xfactors =
        (brighten_lcd + wave) /
        (brighten_lcd + 1.0);

    gl_FragColor = vec4(yfactor * xfactors * colour, 1.0);
}

