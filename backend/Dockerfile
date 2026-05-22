# Usar Node.js versión LTS liviana
FROM node:18-alpine

# Directorio de trabajo
WORKDIR /app

# Copiar configuración de dependencias
COPY package*.json ./

# Instalar dependencias del servidor
RUN npm install

# Copiar el resto del código del servidor
COPY . .

# Compilar TypeScript a JavaScript de producción
RUN npm run build

# Exponer puerto HTTP del HUD backend
EXPOSE 3000

# Iniciar servidor en producción
CMD ["npm", "run", "start:prod"]
