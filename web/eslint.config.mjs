import vitales from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'

const eslintConfig = [
  ...vitales,
  ...ts,
  {
    rules: {
      // Tienda y panel tienen cada uno su raíz: entre ellos se navega con <a>, que carga la página completa.
      '@next/next/no-html-link-for-pages': 'off',
      // Las imágenes ya salen en WebP y a su medida (scripts/patio.py); la demostración estática no tiene optimizador.
      '@next/next/no-img-element': 'off',
      // Recomendaciones del compilador de React, que este proyecto no usa.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    ignores: ['.next/', 'scripts/medir/', 'src/payload-types.ts', 'src/payload-generated-schema.ts'],
  },
]

export default eslintConfig
