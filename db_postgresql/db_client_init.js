import pg from 'pg';
import { public_db_user, public_db_password, db_port, db_database, db_host } from './db_connection.js';

const { Pool, Client } = pg

export const getPgPool = (db_user, db_password) => {

    if(db_user && db_password){

        return new Pool({
            connectionTimeoutMillis:30000,
            host: db_host,
            user: db_user,
            password: db_password,
            database: db_database,
            port: db_port
        });

    } else{

        return new Pool({
            connectionTimeoutMillis:30000,
            host: db_host,
            user: public_db_user,
            password: public_db_password,
            database: db_database,
            port: db_port
        });

    }
};

export const getPgClient = (db_user, db_password) => {

    if(db_user && db_password){

        return new Client({
            host: db_host,
            user: db_user,
            password: db_password,
            database: db_database,
            port: db_port
        });

    } else{

        return new Client({
            host: db_host,
            user: public_db_user,
            password: public_db_password,
            database: db_database,
            port: db_port
        });

    }
};
