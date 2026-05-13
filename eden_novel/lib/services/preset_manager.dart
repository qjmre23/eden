import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Loads every `.preset` file from the bundled `presets/` tree.
///
/// Keys are full asset paths (`presets/orchestration/foo.preset`) so duplicate
/// basenames in different folders do not silently overwrite each other.
/// Callers should use folder-qualified refs (see [OrchestrationPresets]).
class PresetManager {
  PresetManager();

  final Map<String, String> _byAssetPath = {};

  /// All presets keyed by exact Flutter asset path.
  Map<String, String> get presets => Map.unmodifiable(_byAssetPath);

  Future<void> load(AssetBundle bundle) async {
    _byAssetPath.clear();
    final keys = await _listPresetKeys(bundle);
    for (final key in keys) {
      try {
        _byAssetPath[key] = await bundle.loadString(key);
      } catch (e, st) {
        debugPrint('Preset load failed: $key $e\n$st');
      }
    }
    debugPrint('PresetManager: loaded ${_byAssetPath.length} preset files');
  }

  Future<List<String>> _listPresetKeys(AssetBundle bundle) async {
    try {
      final manifest = await AssetManifest.loadFromAssetBundle(bundle);
      return manifest
          .listAssets()
          .where((k) => k.startsWith('presets/') && k.endsWith('.preset'))
          .toList()
        ..sort();
    } catch (e) {
      debugPrint('AssetManifest load failed, trying json: $e');
    }
    try {
      final raw = await bundle.loadString('AssetManifest.json');
      final map = jsonDecode(raw);
      if (map is Map<String, dynamic>) {
        return map.keys
            .where((k) => k.startsWith('presets/') && k.endsWith('.preset'))
            .toList()
          ..sort();
      }
    } catch (e) {
      debugPrint('AssetManifest.json failed: $e');
    }
    return const [];
  }

  /// Resolves [ref] which may be `presets/...`, `category/file.preset`, or `file.preset`.
  String? resolve(String ref) {
    final trimmed = ref.trim();
    if (trimmed.isEmpty) return null;
    if (_byAssetPath.containsKey(trimmed)) return _byAssetPath[trimmed];
    final normalized =
        trimmed.startsWith('presets/') ? trimmed : 'presets/$trimmed';
    if (_byAssetPath.containsKey(normalized)) {
      return _byAssetPath[normalized];
    }
    final tail = normalized.contains('/')
        ? normalized.substring(normalized.lastIndexOf('/') + 1)
        : normalized;
    final matches = _byAssetPath.keys
        .where((k) => k.endsWith('/$tail') || k.endsWith(trimmed))
        .toList()
      ..sort();
    if (matches.length > 1) {
      debugPrint(
        'PresetManager: ambiguous ref "$ref" → ${matches.length} matches; using ${matches.first}',
      );
    }
    if (matches.isEmpty) return null;
    return _byAssetPath[matches.first];
  }

  String? getPreset(String ref) => resolve(ref);

  String stackPresets(List<String> refs) {
    final parts = <String>[];
    for (final r in refs) {
      final c = resolve(r);
      if (c != null && c.trim().isNotEmpty) parts.add(c.trim());
    }
    return parts.join('\n\n---\n\n');
  }
}
