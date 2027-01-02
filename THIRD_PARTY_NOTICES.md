# Third-party notices

This repo copies third-party code only where listed below: the fonts, and the agent skills in `.agents/skills/`.
Runtime dependencies come from npm through `pnpm-lock.yaml`; they are installed, not copied
in. [`docs/dependency-licences.md`](docs/dependency-licences.md) lists their licences.

## Fonts (`design/fonts/`, `docs/design/fonts/`)

The design mockups (`design/`) load these WOFF2 files, and the server puts Hanken Grotesk and
Newsreader into the chat card it serves. Each file is a Latin subset of its family.

- Hanken Grotesk: Copyright 2021 The Hanken Grotesk Project Authors (https://github.com/marcologous/hanken-grotesk). SIL Open Font License 1.1.
- JetBrains Mono: Copyright 2020 The JetBrains Mono Project Authors (https://github.com/JetBrains/JetBrainsMono). SIL Open Font License 1.1.
- Newsreader: Copyright 2020 The Newsreader Project Authors (http://github.com/productiontype/Newsreader). SIL Open Font License 1.1.

The full licence text, with the copyright notices, is in [`design/fonts/OFL.txt`](design/fonts/OFL.txt).

## Agent skills (`.agents/skills/`)

Copied from [expo/skills](https://github.com/expo/skills) (commit 759923e0f388dbdab41d014a47fbf87a74bf6621): `expo-native-ui`, `expo-ui`, `expo-router`, and `expo-animation`. The helper script under `expo-ui/scripts/` is not copied. `expo-animation` also carries its own licence, from its co-author, below. Both are MIT.

### expo/skills (MIT)

```text
The MIT License (MIT)

Copyright (c) 2025-present 650 Industries, Inc. (aka Expo)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### expo-animation (MIT, Emil Kowalski)

```text
MIT License

Copyright (c) 2026 Emil Kowalski

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Not shipped in this repo

- Built output (`dist/`) is not committed. A published build bundles npm dependencies, such as
  `solid-js` and `lucide-solid`; a release that ships a build must add their licence texts here.
