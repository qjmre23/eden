import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';
import 'database/database_helper.dart';
import 'providers.dart';
import 'services/preset_manager.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await DatabaseHelper.instance.database;
  final presets = PresetManager();
  await presets.load(rootBundle);
  runApp(
    ProviderScope(
      overrides: [
        presetManagerProvider.overrideWithValue(presets),
      ],
      child: const EdenNovelApp(),
    ),
  );
}
