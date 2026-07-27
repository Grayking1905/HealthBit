export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret:
    process.env.JWT_SECRET ?? 'dev-healthbit-secret-change-in-production',
  mysql: {
    host: process.env.MYSQL_HOST ?? 'localhost',
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? 'root',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE ?? 'healthbit',
  },
};
