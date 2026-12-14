// Name: LCD Grid
// Author: antiKk
// Version: 4
// SPDX-License-Identifier: GPL-3.0-or-later

// Based on the RetroArch 'lcd1x' shader by jdgleaver (GPL v2 or later),
// itself a tweaked version of 'lcd3x' by Gigaherz (public domain)
//
// Modified by antiKk, 2026:
//   - Native pixel snapping with edge protection
//   - Native-coordinate reuse and simplified grid wave generation

#pragma parameter brighten_scanlines "Brighten Scanlines" 16.00 1.00 32.00 0.50
#pragma parameter brighten_lcd "Brighten LCD" 4.00 1.00 12.00 0.10

uniform float brighten_scanlines;
uniform float brighten_lcd;

void main() {
    const float TAU = 6.283185307179586;

    // Shared native-resolution coordinates
    vec2 n = max(u_native_resolution, vec2(1.0));
    vec2 p = v_uv * n;
    vec2 cell = floor(p);

    // Native pixel snapping with edge protection
    vec2 uv = (clamp(cell, vec2(0.0), n - 1.0) + 0.5) / n;

    // Sample the native pixel
    vec3 colour = texture2D(u_tex, uv).rgb;

    // Column wave in x, scanline wave in y
    // Uses sin(TAU * (f - 0.25)) == -cos(TAU * f)
    vec2 c = cos(TAU * (p - cell));

    // Both modulations share a single normalisation
    float grid =
        (brighten_scanlines - c.y) * (brighten_lcd - c.x) /
        ((brighten_scanlines + 1.0) * (brighten_lcd + 1.0));

    gl_FragColor = vec4(grid * colour, 1.0);
}
