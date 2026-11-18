# Sumar Herbal API

Backend de e-commerce para productos naturistas **Sumar Herbal**, desarrollado con **Python + FastAPI** siguiendo una **Arquitectura Hexagonal**.

---

## Tecnologías

- Python 3.13
- FastAPI
- SQLAlchemy
- SQLite (desarrollo) / PostgreSQL (producción)
- JWT para autenticación
- Pydantic para validación

---

## Arquitectura Hexagonal

app/
├── domain/                  ← Núcleo del negocio (independiente de frameworks)
│   ├── entities/            ← Entidades puras del dominio
│   │   ├── producto.py      ← Entidad Producto con reglas de negocio
│   │   ├── usuario.py       ← Entidad Usuario con roles
│   │   └── orden.py         ← Entidad Orden con items y estados
│   └── ports/               ← Interfaces (contratos) del dominio
│       ├── producto_repository.py
│       ├── usuario_repository.py
│       └── orden_repository.py
├── application/             ← Casos de uso (lógica de negocio)
│   └── use_cases/
│       ├── producto_use_cases.py
│       ├── usuario_use_cases.py
│       └── orden_use_cases.py
├── infrastructure/          ← Implementaciones concretas
│   ├── database/
│   │   ├── models.py        ← Modelos SQLAlchemy
│   │   └── connection.py    ← Conexión a base de datos
│   └── repositories/        ← Implementación de los puertos
│       ├── producto_repository_impl.py
│       ├── usuario_repository_impl.py
│       └── orden_repository_impl.py
└── adapters/                ← Entrada/salida del sistema
└── routes/              ← Routers FastAPI (HTTP)
├── productos_router.py
├── usuarios_router.py
└── ordenes_router.py


---

## Entidades

### Producto
- Nombre, descripción, precio, stock, categoría, imagen, disponible
- Reglas: reducir stock, validar disponibilidad

### Usuario (Perfil de compra)
- Nombre, email, password, rol (admin/cliente), teléfono, dirección
- Reglas: activar/desactivar, verificar rol

### Orden de compra
- Usuario, items (producto + cantidad + precio), estado, dirección de envío
- Estados: pendiente → pagada → enviada → entregada / cancelada
- Reglas: calcular total, avanzar estado, cancelar

---

## Endpoints

### Productos
| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | /api/productos/ | Listar todos |
| GET | /api/productos/?categoria=microdosis | Filtrar por categoría |
| GET | /api/productos/{id} | Obtener por id |
| POST | /api/productos/ | Crear producto |
| PUT | /api/productos/{id} | Actualizar producto |
| DELETE | /api/productos/{id} | Eliminar producto |

### Usuarios
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /api/usuarios/registro | Registrar usuario |
| POST | /api/usuarios/login | Login + JWT |
| GET | /api/usuarios/ | Listar usuarios |
| GET | /api/usuarios/{id} | Obtener por id |
| PUT | /api/usuarios/{id} | Actualizar usuario |

### Órdenes
| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | /api/ordenes/ | Crear orden |
| GET | /api/ordenes/ | Listar todas |
| GET | /api/ordenes/{id} | Obtener por id |
| GET | /api/ordenes/usuario/{id} | Órdenes de un usuario |
| PUT | /api/ordenes/{id}/estado | Actualizar estado |
| DELETE | /api/ordenes/{id}/cancelar | Cancelar orden |

---

## Instalación y ejecución

### 1. Clonar el repositorio
```bash
git clone <repo>
cd sumar-herbal-backend-py
```

### 2. Crear entorno virtual
```bash
python -m venv venv
venv\Scripts\activate
source venv/bin/activate 
```

### 3. Instalar dependencias
```bash
pip install -r requirements.txt
```

### 4. Configurar variables de entorno
Crear archivo `.env` en la raíz:
DATABASE_URL=sqlite:///./sumar_herbal.db
JWT_SECRET=cambia_esto_por_una_cadena_larga_y_aleatoria


### 5. Correr el servidor
```bash
uvicorn main:app --reload
```

### 6. Documentación interactiva
Abrir en el navegador:
http://127.0.0.1:8000/docs


---

## Flujo de una orden de compra

1. Usuario se registra → `POST /api/usuarios/registro`
2. Usuario hace login → `POST /api/usuarios/login` → recibe JWT
3. Se crea la orden con productos → `POST /api/ordenes/`
4. El sistema descuenta el stock automáticamente
5. Admin actualiza el estado → `PUT /api/ordenes/{id}/estado`
6. Flujo: `pendiente` → `pagada` → `enviada` → `entregada`