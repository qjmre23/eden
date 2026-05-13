import 'package:flutter/material.dart';

class EdenTheme {
  static ThemeData dark() {
    const bg = Color(0xFF0F0F1A);
    const surface = Color(0xFF1A1A2E);
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFFE94560),
        brightness: Brightness.dark,
        surface: surface,
      ),
      scaffoldBackgroundColor: bg,
      appBarTheme: const AppBarTheme(
        backgroundColor: surface,
        foregroundColor: Colors.white,
        elevation: 0,
      ),
    );
  }
}
