// Name: ChromaGrid
// Author: antiKk
// Version: 3
// SPDX-License-Identifier: GPL-3.0-or-later

// Based on the RetroArch 'lcd3x' shader by Gigaherz (public domain),
// with the scanline alignment from 'lcd1x' by jdgleaver (GPL v2 or later)
//
// Modified by antiKk, 2026:
//   - RGB subpixels centred within each native pixel
//   - Native pixel snapping with edge protection
//   - Native-coordinate reuse and simplified RGB wave generation

#pragma parameter brighten_scanlines "Brighten Scanlines" 16.00 1.00 32.00 0.50
#pragma parameter brighten_lcd "Brighten LCD" 4.00 1.00 12.00 0.10

uniform float brighten_scanlines;
uniform float brighten_lcd;

void main() {
    const float TAU = 6.283185307179586;
    const vec3 PHASE = vec3(1.0 / 6.0, 0.5, 0.0);

    // Shared native-resolution coordinates
    vec2 n = max(u_native_resolution, vec2(1.0));
    vec2 p = v_uv * n;
    vec2 cell = floor(p);
    vec2 f = p - cell;

    // Native pixel snapping with edge protection
    vec2 uv = (clamp(cell, vec2(0.0), n - 1.0) + 0.5) / n;

    // Sample the native pixel
    vec3 colour = texture2D(u_tex, uv).rgb;

    // Red and green subpixel waves in xy, scanline wave in z
    // The scanline uses sin(TAU * (y - 0.25)) == -cos(TAU * y)
    vec3 c = cos(TAU * (f.xxy - PHASE));

    // The three subpixel waves sum to zero, so blue comes from the other two
    vec3 wave = vec3(c.xy, -(c.x + c.y));

    // Scanline and subpixel modulation, sharing a single normalisation
    vec3 grid =
        (brighten_scanlines - c.z) * (brighten_lcd + wave) /
        ((brighten_scanlines + 1.0) * (brighten_lcd + 1.0));

    gl_FragColor = vec4(grid * colour, 1.0);
}
