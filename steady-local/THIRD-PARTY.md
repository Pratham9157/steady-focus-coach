# Work by others in Steady's design

The lake, the tree, the lanterns, the shows, the victory music, and the rain, crickets, bowls and soft noise were made for Steady.
Some moving parts of the interface were rewritten in plain JavaScript and CSS after components from two open libraries.

## Motion Primitives

https://motion-primitives.com. The dock, the rolling numbers, the light that runs around the text boxes and the words that come out of a blur.

MIT License. Copyright (c) 2024 ibelick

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

## Watermelon UI

https://github.com/WatermelonCorp/watermelon-platform. The task pile, the puzzle cards you swipe, the ruler that sets the length of a session, and the habit buttons that fill.

MIT License. Copyright (c) 2026 Watermelon Platform Contributors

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

## Recordings

All of them were cut, evened out in loudness and converted to Opus. The nature recordings were also made into loops without a seam, the thunder was softened, and the birds were softened and given a little echo.

| In the app | Recording | By | Licence |
|---|---|---|---|
| Piano 1 | [Satie, Gymnopédie No. 1](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg) | Robin Alciatore, Musopen | Public domain |
| Piano 2 | [Bach, Aria of the Goldberg Variations](https://commons.wikimedia.org/wiki/File:Kimiko_Ishizaka_-_01_-_Aria.ogg) | Kimiko Ishizaka | CC0 |
| Piano 3 | [Debussy, Clair de lune](https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg) | Laurens Goedhart | Public domain |
| Piano 4 | [Chopin, Nocturne Op. 9 No. 2](https://archive.org/details/musopen-chopin-complete-works-flac) | Musopen | CC0 |
| Guitar 1, 3, 5 | Satie, Gymnopédies [No. 1](https://commons.wikimedia.org/wiki/File:Satie_Gymnopedie_No_1_performed_by_Michael_Laucke.flac), [No. 2](https://commons.wikimedia.org/wiki/File:Satie_Gymnopedie_No_2_performed_by_Michael_Laucke.flac) and [No. 3](https://commons.wikimedia.org/wiki/File:Satie_Gymnopedie_No_3_performed_by_Michael_Laucke.flac) | Michael Laucke | Public domain |
| Guitar 2, 4 | [Beethoven, Moonlight Sonata, and Tárrega, Lágrima](https://archive.org/details/jamendo-170782) | Mark Bodino | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Fire | [Campfire sound ambience](https://commons.wikimedia.org/wiki/File:Campfire_sound_ambience.ogg) | Glaneur de sons | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Waves | [Caleta Portales, sea waves](https://archive.org/details/aporee_37577_43022) | Felix Blume | Public domain |
| Wind | [Wind in the trees leaves, Valley Traouïero](https://archive.org/details/aporee_45007_51137) | Yponomeutaneko | Public domain |
| Birds | [Pszczelnik Park 1, Siemianowice Śląskie, morning birds](https://archive.org/details/aporee_44674_50776) | jedrzej | Public domain |
| Thunder | [Thunderstorm after hot summer day](https://commons.wikimedia.org/wiki/File:Thunderstorm_after_hot_summer_day_17_minutes_02_of_04.ogg) | stephan | Public domain |
| Stream | [Stream, river, water, up close](https://commons.wikimedia.org/wiki/File:433589_jackthemurray_stream-river-water-up-close.wav) | jackthemurray | CC0 |

### Sounds of the games

Single notes and touches, cut, evened out in loudness and converted to Opus. All of them are CC0. They are in `app/sounds/play/`.

| In the app | Recording | By |
|---|---|---|
| Wood notes, metal notes, the low knock and the tiles | Marimba, vibraphone and wood block of the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) | Versilian Studios |
| Cards | Card slides of [Casino Audio](https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips) | Kenney |
| Pencil | [Pencil #1](https://bigsoundbank.com/pencil-s0221.html) | Joseph Sardin, BigSoundBank |

## Fetched at the first start

These are not in this repository. `scripts/setup.ps1` gets them from their makers, and the programs bring their licence along: [Electron](https://github.com/electron/electron) (MIT, with Chromium, see `runtime/LICENSES.chromium.html`), [MediaPipe](https://github.com/google-ai-edge/mediapipe) and its models (Apache 2.0), [Transformers.js](https://github.com/huggingface/transformers.js) (Apache 2.0), [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT), [rcedit](https://github.com/electron/rcedit) (MIT, gives the window program Steady's name and icon) [Whisper base.en](https://huggingface.co/Xenova/whisper-base.en) (Apache 2.0), the coach's voice [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0) and [phonemizer](https://github.com/xenova/phonemizer.js) (Apache 2.0, contains [eSpeak NG](https://github.com/espeak-ng/espeak-ng), GPL 3.0), which tells that voice how words are pronounced.

## Videos

The videos on the Break page belong to the people named under each of them. They play in YouTube's own player. Steady holds only their titles, lengths and addresses. New videos come from the public lists of their channels, search results from the YouTube Data API with the key of the person who searches. Search results are only those whose owners allow them in other apps.

## Lexend and Newsreader

The typefaces. Lexend, https://github.com/googlefonts/lexend, see [app/fonts/OFL.txt](app/fonts/OFL.txt). Newsreader, for the quotes, https://github.com/productiontype/Newsreader, see [app/fonts/OFL-Newsreader.txt](app/fonts/OFL-Newsreader.txt). Both under the SIL Open Font License 1.1.
