import 'package:flutter/material.dart';

class NeonButton extends StatefulWidget {
  final bool active;
  final VoidCallback onTap;

  const NeonButton({
    super.key,
    required this.active,
    required this.onTap,
  });

  @override
  State<NeonButton> createState() => _NeonButtonState();
}

class _NeonButtonState extends State<NeonButton> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _pulseAnimation;

  @override
  void initState() {
    super.initState();
    
    // Controlador de animación para el efecto de pulso neón respirable
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 1),
    );

    _pulseAnimation = Tween<double>(begin: 8.0, end: 24.0).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );

    if (widget.active) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant NeonButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.active) {
      _controller.repeat(reverse: true);
    } else {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final primaryColor = Theme.of(context).colorScheme.primary;
    
    return GestureDetector(
      onTap: widget.onTap,
      child: AnimatedBuilder(
        animation: _pulseAnimation,
        builder: (context, child) {
          return Container(
            width: 140,
            height: 140,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: widget.active 
                ? const Color(0xFF2E0C00) // Fondo naranja/rojo oscuro encendido
                : const Color(0xFF1E1E1E), // Fondo gris metálico apagado
              border: Border.all(
                color: widget.active ? primaryColor : const Color(0xFF444444),
                width: 3,
              ),
              boxShadow: widget.active
                  ? [
                      BoxShadow(
                        color: primaryColor.withOpacity(0.6),
                        blurRadius: _pulseAnimation.value,
                        spreadRadius: 2,
                      ),
                      BoxShadow(
                        color: primaryColor,
                        blurRadius: _pulseAnimation.value / 2,
                        inset: true,
                      ),
                    ]
                  : [
                      const BoxShadow(
                        color: Colors.black54,
                        blurRadius: 4,
                        offset: Offset(2, 4),
                      )
                    ],
            ),
            child: Center(
              child: Icon(
                Icons.power_settings_new,
                size: 56,
                color: widget.active ? primaryColor : const Color(0xFF555555),
                shadows: widget.active
                    ? [
                        Shadow(
                          color: primaryColor,
                          blurRadius: 10,
                        )
                      ]
                    : null,
              ),
            ),
          );
        },
      ),
    );
  }
}
