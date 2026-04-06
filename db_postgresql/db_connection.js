
import pg_pkg from "pg";
const { Pool } = pg_pkg;

export const db_host = 'postgresql';
export const db_database = 'kudinov_my_hero';
export const db_port = '5432';
export const public_db_user = 'kudinov_public_user';
export const public_db_password = 'Knv26Cy52cU25YS9v5Jc55';

export const auth_service_host = 'auth_service:8081';

export const pool = new Pool({
    database:db_database,
    host: db_host,
    port: db_port,
    user: public_db_user,
    password: public_db_password
});


