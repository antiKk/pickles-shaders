// Name: Pixel Cover Interpolation + LCD Grid
// Author: antiKk
// Version: 2
// SPDX-License-Identifier: GPL-3.0-or-later
//
// Uses pixel coverage to reduce uneven pixel widths when scaling
// to non-integer resolutions. A single bilinear sample is used
// to blend neighbouring texels.
//
// The LCD grid is applied after interpolation. It is based on the
// RetroArch 'lcd1x' shader by jdgleaver (GPL v2 or later), itself a
// tweaked version of 'lcd3x' by Gigaherz (public domain).
// Modified by antiKk, 2026.
//
// Softness controls the width of the sampling footprint:
//   0.00 = sharpest result
//   1.00 = widest blend (conventional bilinear when Edge Sharpness is 0.00)
//
// Edge Sharpness controls the shape of the blend:
//   0.00 = linear
//   1.00 = quintic (sharper transitions)
//
// REQUIRES LINEAR texture filtering.

#pragma parameter softness "Interpolation Softness" 0.25 0.00 1.00 0.05
#pragma parameter shape "Edge Sharpness" 0.50 0.00 1.00 0.05
#pragma parameter brighten_scanlines "Brighten Scanlines" 16.00 1.00 32.00 0.50
#pragma parameter brighten_lcd "Brighten LCD" 4.00 1.00 12.00 0.10

// Use the quintic curve instead of smoothstep.
#define USE_QUINTIC

uniform float softness;
uniform float shape;
uniform float brighten_scanlines;
uniform float brighten_lcd;

void main() {
    // ---------------------------------------------------------
    // Pixel Cover Interpolation
    // ---------------------------------------------------------

    highp vec2 native  = max(u_native_resolution, vec2(1.0));
    highp vec2 out_res = max(u_resolution, vec2(1.0));

    // Box width in source texels, per axis.
    // min() keeps downscaling safe (falls back to bilinear).
    highp vec2 d = min(mix(native / out_res, vec2(1.0), softness), vec2(1.0));

    highp vec2 t = v_uv * native;       // sample centre in texel space
    highp vec2 k = floor(t + 0.5 * d);  // texel boundary the box crosses

    // Fraction of the box covered by the previous texel
    // (0 if the box does not cross a boundary).
    highp vec2 wl = clamp((k - t) / d + 0.5, 0.0, 1.0);

    // Reshape the transition.
#ifdef USE_QUINTIC
    highp vec2 s = wl * wl * wl * (wl * (wl * 6.0 - 15.0) + 10.0);
#else
    highp vec2 s = wl * wl * (3.0 - 2.0 * wl);
#endif
    wl = mix(wl, s, shape);

    // Clamp to the outer texel centres in texel space, then normalise once.
    highp vec2 p = clamp(k + 0.5 - wl, vec2(0.5), native - 0.5);

    vec3 colour = texture2D(u_tex, p / native).rgb;

    // ---------------------------------------------------------
    // LCD Grid
    // ---------------------------------------------------------

    const highp float TAU = 6.283185307179586;

    // Column wave in x, scanline wave in y.
    // Uses sin(TAU * (f - 0.25)) == -cos(TAU * f).
    highp vec2 c = cos(TAU * fract(t));

    // Both modulations share a single normalisation.
    float grid =
        (brighten_scanlines - c.y) * (brighten_lcd - c.x) /
        ((brighten_scanlines + 1.0) * (brighten_lcd + 1.0));

    gl_FragColor = vec4(grid * colour, 1.0);
}
