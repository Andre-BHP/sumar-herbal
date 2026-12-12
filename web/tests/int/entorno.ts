process.env.DATABASE_URL = 'postgresql://postgres:postgres@127.0.0.1:54330/prueba'
process.env.PAYLOAD_SECRET = 'prueba-'.padEnd(48, 'x')
process.env.PAGOS_SIMULADOS = '1'
process.env.APP_ENTORNO = 'pruebas'
process.env.RESEND_API_KEY = ''
