import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/dashboard_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const IotScifiApp());
}

class IotScifiApp extends StatelessWidget {
  const IotScifiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HUD IoT Monitor',
      debugShowCheckedModeBanner: false,
      
      // Aplicación estricta del tema oscuro futurista con Material 3
      themeMode: ThemeMode.dark,
      darkTheme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF0A0A0A), // Negro Profundo
        
        // Paleta de colores futuristas requerida
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFFFF4500),      // Naranja-Rojo Neón
          secondary: Color(0xFFFF6000),    // Naranja Brillante
          error: Color(0xFFCC0000),        // Rojo Acento
          surface: Color(0xFF111111),      // Negro Carbón para paneles
          background: Color(0xFF0A0A0A),
        ),

        // Fuentes HUD cargadas dinámicamente
        textTheme: TextTheme(
          displayLarge: GoogleFonts.orbitron(
            fontSize: 32,
            fontWeight: FontWeight.bold,
            color: Colors.white,
            shadows: [
              const Shadow(
                color: Color(0xFFFF4500),
                blurRadius: 8,
              )
            ]
          ),
          titleLarge: GoogleFonts.orbitron(
            fontSize: 20,
            fontWeight: FontWeight.bold,
            color: const Color(0xFFFF4500),
          ),
          bodyMedium: GoogleFonts.rajdhani(
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: Colors.white,
          ),
          labelSmall: GoogleFonts.shareTechMono(
            fontSize: 14,
            color: const Color(0xFF888888),
          ),
        ),

        // Decoraciones de Inputs de terminal
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: const Color(0xFF111111),
          labelStyle: GoogleFonts.rajdhani(color: const Color(0xFFFF4500), letterSpacing: 2),
          floatingLabelStyle: GoogleFonts.orbitron(color: const Color(0xFFFF4500)),
          hintStyle: GoogleFonts.shareTechMono(color: const Color(0xFFFF4500).withOpacity(0.4)),
          enabledBorder: const UnderlineInputBorder(
            borderSide: BorderSide(color: Color(0xFFFF4500), width: 1),
          ),
          focusedBorder: const UnderlineInputBorder(
            borderSide: BorderSide(color: Color(0xFFFF4500), width: 2),
          ),
        ),
      ),
      
      // Rutas HUD del SPA móvil
      initialRoute: '/splash',
      routes: {
        '/splash': (context) => const SplashScreen(),
        '/login': (context) => const LoginScreen(),
        '/dashboard': (context) => const DashboardScreen(),
      },
    );
  }
}
