import '../core/utils.dart';

class ValidationService {
  /// Blocks cross-genre contamination: [forbidden_fields] must not appear as keys
  /// inside [character_metadata_registry] (expandable per-character dynamic fields).
  bool validateWorldState(Map<String, dynamic> world) {
    final forbidden = world['forbidden_fields'];
    if (forbidden is! List) return true;
    final forbiddenSet = forbidden.whereType<String>().toSet();
    if (forbiddenSet.isEmpty) return true;
    for (final k in world.keys) {
      if (forbiddenSet.contains(k)) return false;
    }
    final reg = world['character_metadata_registry'];
    if (reg is! Map) return true;
    final keys = reg.keys.map((e) => e.toString()).toSet();
    for (final f in forbiddenSet) {
      if (keys.contains(f)) {
        return false;
      }
    }
    return true;
  }

  bool validateSkillJson(Map<String, dynamic> j) {
    return j['name'] is String && j['description'] is String;
  }

  Map<String, dynamic> repairOrEmpty(String raw) => safeJsonDecode(raw);
}
