import 'dart:convert';
import 'dart:math' as math;

String safeJsonEncode(Object? o) {
  try {
    return const JsonEncoder.withIndent('  ').convert(o);
  } catch (_) {
    return '{}';
  }
}

Map<String, dynamic> safeJsonDecode(String s) {
  try {
    final v = jsonDecode(s);
    if (v is Map<String, dynamic>) return v;
    if (v is Map) return Map<String, dynamic>.from(v);
  } catch (_) {}
  return {};
}

int hashColorForUid(String uid) {
  var h = 0;
  for (final c in uid.codeUnits) {
    h = (h * 31 + c) & 0x7fffffff;
  }
  final r = 120 + (h % 100);
  final g = 120 + ((h >> 8) % 100);
  final b = 120 + ((h >> 16) % 100);
  return (0xFF << 24) | (r << 16) | (g << 8) | b;
}

double estimateGbFromBytes(int bytes) => bytes / (1024 * 1024 * 1024);

String formatSpeedMbs(double bytesPerSecond) =>
    '${(bytesPerSecond / (1024 * 1024)).toStringAsFixed(2)} MB/s';

String formatEta(Duration d) {
  if (d.inSeconds < 0 || d.inSeconds > 86400 * 7) return '—';
  final m = d.inMinutes;
  final s = d.inSeconds % 60;
  return '${m}m ${s}s';
}

Duration etaFromSpeed(int remainingBytes, double bytesPerSecond) {
  if (bytesPerSecond <= 0) return Duration.zero;
  final sec = (remainingBytes / bytesPerSecond).ceil();
  return Duration(seconds: math.max(0, sec));
}
