import 'package:flutter/material.dart';

extension StringX on String? {
  bool get isNullOrEmpty => this == null || this!.isEmpty;
}

extension IntColor on int {
  Color toColor() => Color(this);
}
