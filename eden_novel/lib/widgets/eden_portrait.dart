import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

/// Renders a portrait from either a bundled `assets/...` path or an on-disk file path.
class EdenPortrait extends StatelessWidget {
  const EdenPortrait({
    super.key,
    required this.path,
    this.size = 44,
    this.fit = BoxFit.cover,
  });

  final String? path;
  final double size;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    final p = path?.trim();
    if (p == null || p.isEmpty) {
      return SizedBox(
        width: size,
        height: size,
        child: const Icon(Icons.person_outline),
      );
    }
    if (p.startsWith('assets/')) {
      return Image.asset(
        p,
        width: size,
        height: size,
        fit: fit,
        errorBuilder: (_, __, ___) => _broken(),
      );
    }
    if (!kIsWeb) {
      final f = File(p);
      if (f.existsSync()) {
        return Image.file(
          f,
          width: size,
          height: size,
          fit: fit,
          errorBuilder: (_, __, ___) => _broken(),
        );
      }
    }
    return _broken();
  }

  Widget _broken() => SizedBox(
        width: size,
        height: size,
        child: Icon(Icons.broken_image_outlined, size: size * 0.5),
      );
}

ImageProvider<Object>? edenPortraitImageProvider(String? path) {
  final p = path?.trim();
  if (p == null || p.isEmpty) return null;
  if (p.startsWith('assets/')) return AssetImage(p);
  if (!kIsWeb && File(p).existsSync()) return FileImage(File(p));
  return null;
}
