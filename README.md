
# CRUD SQLite

Este projeto é um aplicativo simples utilizando **Ionic**, **Angular** e **Capacitor**, implementando um CRUD completo com banco de dados **SQLite**.  
Ideal para estudos, prototipação e projetos mobile offline-first.

##  O que foi utilizado
- **Ionic 7**
- **Angular (modo NgModules)**
- **Capacitor**
- **SQLite (plugin capacitor-community/sqlite)**

##  Instalação e Configuração passo a passo

### 1. Criar o projeto Ionic
```bash
ionic start crud-sqlite blank --type=angular --capacitor
cd crud-sqlite
``` 

Atenção: Utilize NgModules durante a criação.

### 2. Instale dependências do SQLite
```bash
npm install @capacitor-community/sqlite
npm install @capacitor/core
npm install @capacitor/android @capacitor/ios
```
Sincronizar com o Capacitor:
```bash
 npx cap sync
```

## Rodar o projeto
Web:

```bash
ionic serve
```




