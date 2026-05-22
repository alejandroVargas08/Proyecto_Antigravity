import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../services/api_service.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  
  bool _isLogin = true;
  bool _isLoading = false;
  
  final _nombreCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passCtrl = TextEditingController();

  // Mostrar Cyber-Snackbar estilizado
  void _mostrarCyberAlerta(String mensaje) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: const Color(0xFF111111),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          side: const BorderSide(color: Color(0xFFFF4500), width: 1),
          borderRadius: BorderRadius.circular(4),
        ),
        content: Row(
          children: [
            const Icon(Icons.terminal, color: Color(0xFFFF4500)),
            const SizedBox(width: 15),
            Expanded(
              child: Text(
                mensaje.toUpperCase(),
                style: GoogleFonts.shareTechMono(color: Colors.white, fontSize: 13),
              ),
            ),
          ],
        ),
        duration: const Duration(seconds: 4),
      ),
    );
  }

  // Procesar Autenticación
  Future<void> _procesarAutenticacion() async {
    if (!_formKey.currentState!.validate()) return;
    
    setState(() => _isLoading = true);
    
    final email = _emailCtrl.text.trim();
    final pass = _passCtrl.text.trim();
    final nombre = _nombreCtrl.text.trim();

    if (_isLogin) {
      final res = await ApiService.login(email, pass);
      setState(() => _isLoading = false);

      if (res['exito'] == true) {
        if (ApiService.mockMode) {
          _mostrarCyberAlerta("⚠️ HOST OFF. INICIANDO MODO SIMULACIÓN LOCAL");
        } else {
          _mostrarCyberAlerta("ENLACE ESTABLECIDO. ACCESO CONCEDIDO");
        }
        
        if (mounted) {
          Navigator.pushReplacementNamed(context, '/dashboard');
        }
      } else {
        _mostrarCyberAlerta("❌ ERROR DE FIRMA: ${res['message'] ?? 'Credenciales inválidas'}");
      }
    } else {
      final res = await ApiService.register(nombre, email, pass);
      setState(() => _isLoading = false);

      if (res['exito'] == true) {
        _mostrarCyberAlerta("REGISTRO EXITOSO. INICIANDO ENLACE AUTOMÁTICO...");
        setState(() {
          _isLogin = true;
        });
        _procesarAutenticacion(); // Iniciar sesión automáticamente
      } else {
        _mostrarCyberAlerta("❌ REGISTRO DENEGADO: ${res['message']}");
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final primaryColor = Theme.of(context).colorScheme.primary;

    return Scaffold(
      body: Stack(
        children: [
          // Grilla Sci-Fi
          Positioned.fill(
            child: GridPaper(
              color: primaryColor.withOpacity(0.015),
              divisions: 2,
              subdivisions: 1,
              interval: 120,
            ),
          ),
          Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Container(
                padding: const EdgeInsets.all(30),
                decoration: BoxDecoration(
                  color: const Color(0xFF111111).withOpacity(0.9),
                  border: Border.all(color: primaryColor.withOpacity(0.4), width: 1.5),
                  boxShadow: [
                    BoxShadow(
                      color: primaryColor.withOpacity(0.1),
                      blurRadius: 20,
                      spreadRadius: 2,
                    )
                  ],
                ),
                child: Form(
                  key: _formKey,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      // Encabezado Terminal
                      Text(
                        _isLogin ? 'ACCESO AL SISTEMA' : 'REGISTRO DE ENLACE',
                        textAlign: Center,
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          letterSpacing: 2,
                          color: Colors.white,
                          shadows: [
                            Shadow(color: primaryColor, blurRadius: 4),
                          ]
                        ),
                      ),
                      const SizedBox(height: 5),
                      Text(
                        _isLogin ? 'INGRESE SUS CREDENCIALES DE ENLACE' : 'CREAR NUEVAS CREDENCIALES HUD',
                        textAlign: Center,
                        style: GoogleFonts.shareTechMono(color: primaryColor, fontSize: 11),
                      ),
                      const SizedBox(height: 35),
                      
                      // Input Nombre (Solo en Registro)
                      if (!_isLogin) ...[
                        TextFormField(
                          controller: _nombreCtrl,
                          style: GoogleFonts.shareTechMono(color: Colors.white),
                          decoration: const InputDecoration(
                            labelText: 'OPERADOR ID',
                            hintText: 'OPERADOR_01',
                          ),
                          validator: (val) => val == null || val.isEmpty ? 'Requerido' : null,
                        ),
                        const SizedBox(height: 20),
                      ],

                      // Input Email
                      TextFormField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        style: GoogleFonts.shareTechMono(color: Colors.white),
                        decoration: const InputDecoration(
                          labelText: 'FRECUENCIA EMAIL',
                          hintText: 'canal@iot.net',
                        ),
                        validator: (val) {
                          if (val == null || val.isEmpty) return 'Requerido';
                          if (!val.contains('@')) return 'Email inválido';
                          return null;
                        },
                      ),
                      const SizedBox(height: 20),

                      // Input Contraseña
                      TextFormField(
                        controller: _passCtrl,
                        obscureText: true,
                        style: GoogleFonts.shareTechMono(color: Colors.white),
                        decoration: const InputDecoration(
                          labelText: 'FIRMA DIGITAL',
                          hintText: '••••••••',
                        ),
                        validator: (val) => val == null || val.length < 6 ? 'Mínimo 6 caracteres' : null,
                      ),
                      const SizedBox(height: 40),

                      // Botón Login / Registro con Glow
                      ElevatedButton(
                        onPressed: _isLoading ? null : _procesarAutenticacion,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.transparent,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(0),
                            side: BorderSide(color: primaryColor, width: 2),
                          ),
                          elevation: 0,
                          shadowColor: primaryColor,
                        ).copyWith(
                          elevation: MaterialStateProperty.resolveWith((states) => 0),
                        ),
                        child: _isLoading
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
                              )
                            : Text(
                                _isLogin ? 'INICIAR SESIÓN' : 'REGISTRAR OPERADOR',
                                style: GoogleFonts.orbitron(
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 2,
                                  fontSize: 14,
                                ),
                              ),
                      ),
                      
                      const SizedBox(height: 25),

                      // Cambiar Pantalla
                      TextButton(
                        onPressed: () {
                          setState(() {
                            _isLogin = !_isLogin;
                          });
                        },
                        child: Text(
                          _isLogin ? 'REGISTRAR ENLACE DISPOSITIVO' : 'VOLVER A ACCESO',
                          style: GoogleFonts.shareTechMono(color: primaryColor, fontSize: 13),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          )
        ],
      ),
    );
  }
}
