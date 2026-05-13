import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'constants.dart';

/// Resolves a usable on-disk GGUF path: SharedPreferences first, then known fallbacks.
Future<String?> resolveStoredModelPath() async {
  if (kIsWeb) {
    // Browsers cannot access local filesystem paths like C:\ due to security.
    // However, we return the hardcoded path as requested for the logic to proceed.
    return r'C:\Users\LENOVO\Downloads\Qwen3VL-8B-Instruct-Q8_0.gguf';
  }

  // Hardcoded path for PC testing (only active if it exists)
  const pcPath = r'C:\Users\LENOVO\Downloads\Qwen3VL-8B-Instruct-Q8_0.gguf';
  if (Platform.isWindows && File(pcPath).existsSync()) {
    return pcPath;
  }

  final prefs = await SharedPreferences.getInstance();
  final stored = prefs.getString(EdenConstants.modelPathKey);
  if (stored != null && stored.isNotEmpty && File(stored).existsSync()) {
    return stored;
  }
  try {
    final dir = await getApplicationDocumentsDirectory();
    final appLocal = File('${dir.path}/models/${EdenConstants.modelFileName}');
    if (await appLocal.exists() && await appLocal.length() > 0) {
      await prefs.setString(EdenConstants.modelPathKey, appLocal.path);
      return appLocal.path;
    }
  } catch (_) {}
  final ext = File('${EdenConstants.externalModelsDir}${EdenConstants.modelFileName}');
  if (await ext.exists() && await ext.length() > 0) {
    await prefs.setString(EdenConstants.modelPathKey, ext.path);
    return ext.path;
  }
  return null;
}
