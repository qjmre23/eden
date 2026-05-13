# Eden Novel — Build & Validation Report

Generated after a static full-repo audit and targeted fixes (no Flutter/Dart SDK was available in the audit environment to run `flutter analyze` or compile).

## Changes applied in this pass

- **Orchestration**: Expanded preset stack (optional files skipped safely), injected relationship lines + memory summaries, post-scene world-state updates (`current_scene`, `scene_count_since_chapter`, `current_chapter`, `current_location`, `established_locations`), chapter generation on `/**chapter_end:true**/` **or** every **10** scenes, structured tag handling (`character_update`, `relationship_update`, `world_event`, `faction_change`, `skill_unlock`), scene↔character linking for `new_character`, ordered persist (scene row then memory summary).
- **Novels**: Default **skill_tree_nodes** seed on create (two paths × three tiers); **`forkActiveTimeline`** for chapter “Yes” branch; world JSON copied to new timeline.
- **Chapters UI**: “Yes” on replay dialog now forks timeline and refreshes list.
- **Story UI**: Loads **SQLite `bubble_color`** per speaker when present; falls back to hash color.
- **Portraits**: New characters get **deterministic `bubble_color`** via `hashColorForUid(uid)`.
- **Ask Eden**: Prompt includes **character rows** (uid, display_name, metadata, role).
- **Pilot**: JSON index fallback via **regex** on model text (still no RNG for decisions).
- **Parsing**: `narrative_parser.dart` **import-before-export** order for cleaner analysis.
- **Progression UI**: Safer **`num` → `int`** casts for JSON-backed stats / unspent points.
- **Models**: `CharacterRow.bubble_color` tolerates **`num`** from SQLite.
- **World panel**: Null-safe **`active_timeline_id`**.
- **Inventory**: **`safeJsonDecode`** so corrupt JSON cannot crash the panel.
- **Routing**: **`errorBuilder`** on `GoRouter` for unknown routes.
- **Android**: **`READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE`** scoped with **`maxSdkVersion`** + **`tools` namespace** (Play / SDK 34 alignment).
- **Model setup**: External GGUF picker shows **MB** instead of raw bytes.

## Recommended toolchain (local PC)

| Component | Recommendation |
|-----------|----------------|
| **Flutter** | **3.24.x or 3.27.x** stable (Dart **≥ 3.5.0** to match `pubspec.yaml`). |
| **Android SDK** | **API 34** (compileSdk/targetSdk already 34 in `android/app/build.gradle`). |
| **Android minSdk** | **26** (already set). |
| **NDK** | Install the NDK version pinned by Flutter for your channel (shown after `flutter doctor -v` under “Android toolchain”). Many **llama.cpp**-style plugins require a matching NDK for native builds. |
| **Gradle** | **8.9** (see `android/gradle/wrapper/gradle-wrapper.properties`). |
| **Android Gradle Plugin** | **8.7.0** (see `android/settings.gradle` plugins block). |
| **JDK** | **17** (matches `compileOptions` / `kotlinOptions` in `android/app/build.gradle`). |

## Local build steps

```text
cd eden_novel
flutter pub get
flutter doctor -v
flutter analyze
flutter test
flutter build apk --release
```

Install the APK on a device with enough storage for the **~8–9 GB** GGUF, complete **Model setup** (download or `/storage/emulated/0/models/`), then create a novel and open **Story**.

## Remaining gaps / product risks

- **VL GGUF**: The project targets **Qwen3-VL** weights; **`llamadart`** must support your exact GGUF variant on Android (ABI, Vulkan/CPU, context length). If load fails, check native logs and plugin compatibility.
- **Performance**: Large prompts (many stacked presets + world JSON) + **1024** output tokens per scene can be slow on CPU-only devices; consider lowering `maxTokens` or trimming stacks on low-RAM devices.
- **Permissions**: **`MANAGE_EXTERNAL_STORAGE`** is sensitive on Play; side-load / internal testing is easier than store review with this permission.
- **Pilot fallback**: If the model returns non-JSON, choice index falls back to **`0`** after regex attempt — not random, but may be suboptimal narratively.
- **Timeline fork**: Copies **world_state** to a new timeline; it does **not** clone scenes/chapters/memories into the new branch (future work if you need full alternate-history replay).
- **Older novels**: Novels created **before** this update have **no** `skill_tree_nodes` rows until you add a migration or re-seed.
- **Streaming UI**: `ModelService.completeStream` exists but the story UI still uses **one-shot** completion for scenes (no per-token bubble streaming yet).
- **Preset registry table**: `presets_registry` is still **unused** at runtime (optional future: hash presets on boot).

## Likely dependency / Gradle issues

- **`llamadart`**: Native build must succeed for your ABI; first `flutter build apk` may download extra Android artifacts.
- **Plugin + AGP 8.7**: If a plugin pins older AGP, use `dependency_overrides` only as a last resort after reading the plugin’s issue tracker.

## Static audit limitation

This machine did **not** run `flutter pub get`, `flutter analyze`, or an APK build. After installing Flutter, treat **`flutter analyze`** output as authoritative for any type/API issues (e.g. `GoRouter` minor API differences between patch versions).
