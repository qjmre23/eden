import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'database/database_helper.dart';
import 'services/ask_eden_service.dart';
import 'services/chapter_service.dart';
import 'services/memory_service.dart';
import 'services/model_service.dart';
import 'services/novel_service.dart';
import 'services/orchestration_service.dart';
import 'services/pilot_service.dart';
import 'services/portrait_service.dart';
import 'services/preset_manager.dart';
import 'services/progression_service.dart';
import 'services/sync_service.dart';
import 'services/validation_service.dart';
import 'services/world_state_service.dart';

final sharedPreferencesProvider =
    FutureProvider<SharedPreferences>((ref) => SharedPreferences.getInstance());

final databaseHelperProvider = Provider<DatabaseHelper>((ref) {
  return DatabaseHelper.instance;
});

/// Overridden in [main] after [PresetManager.load].
final presetManagerProvider = Provider<PresetManager>(
  (ref) => throw StateError('presetManagerProvider not bootstrapped'),
);

final modelServiceProvider = Provider<ModelService>((ref) => ModelService());

final worldStateServiceProvider = Provider<WorldStateService>((ref) {
  return WorldStateService(ref.watch(databaseHelperProvider));
});

final memoryServiceProvider = Provider<MemoryService>((ref) {
  return MemoryService(ref.watch(databaseHelperProvider));
});

final novelServiceProvider = Provider<NovelService>((ref) {
  return NovelService(ref.watch(databaseHelperProvider));
});

final progressionServiceProvider = Provider<ProgressionService>((ref) {
  return ProgressionService(
    ref.watch(databaseHelperProvider),
    ref.watch(modelServiceProvider),
  );
});

final chapterServiceProvider = Provider<ChapterService>((ref) {
  return ChapterService(
    ref.watch(databaseHelperProvider),
    ref.watch(modelServiceProvider),
  );
});

final validationServiceProvider = Provider<ValidationService>((ref) {
  return ValidationService();
});

final portraitServiceProvider = Provider<PortraitService>((ref) {
  return PortraitService(ref.watch(databaseHelperProvider));
});

final pilotServiceProvider = Provider<PilotService>((ref) {
  return PilotService(
    ref.watch(modelServiceProvider),
    ref.watch(worldStateServiceProvider),
    ref.watch(memoryServiceProvider),
  );
});

final askEdenServiceProvider = Provider<AskEdenService>((ref) {
  return AskEdenService(
    ref.watch(modelServiceProvider),
    ref.watch(memoryServiceProvider),
    ref.watch(worldStateServiceProvider),
    ref.watch(databaseHelperProvider),
    ref.watch(presetManagerProvider),
  );
});

final syncServiceProvider = Provider<SyncService>((ref) => SyncService());

final orchestrationServiceProvider = Provider<OrchestrationService>((ref) {
  return OrchestrationService(
    db: ref.watch(databaseHelperProvider),
    model: ref.watch(modelServiceProvider),
    presets: ref.watch(presetManagerProvider),
    world: ref.watch(worldStateServiceProvider),
    memory: ref.watch(memoryServiceProvider),
    progression: ref.watch(progressionServiceProvider),
    chapterService: ref.watch(chapterServiceProvider),
    validation: ref.watch(validationServiceProvider),
    portrait: ref.watch(portraitServiceProvider),
  );
});
