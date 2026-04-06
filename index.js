'use strict'

import 'dotenv/config';

const PORT = 8080;

import formData from 'express-form-data';
import express from 'express';
import path from 'path';
import got from 'got';
import { publicRouter } from './routers/public_router.js';
import cors from 'cors';

import { logger } from './helpers/logger.js';

let app = express();

//////////////////////////////////////////////////////////////////  if using proxy (e.g. nginx)
app.set('trust proxy', 1);
/////////////////////////////////////////////////////////////////////////////////////////////////

import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.use(express.static(path.join(__dirname, "public")));
app.set('view engine', 'ejs');
app.set("views", "./views");

/////////////////////////// admin routes: /////////////////////////////////////////
app.use(formData.parse());

app.use(express.json());

import cookieParser from 'cookie-parser';

app.use(cookieParser());

import helmet from 'helmet';

app.use(cors());
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      "script-src": ["'self'", "telegram.org", "vk.com"],
      "img-src": ["'self'", "telegram.org", "vk.com", 'data:image/svg+xml'],
      "frame-src": ["'self'", "t.me"],
    },
  },
}),);

app.use('/', publicRouter);

import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';

const pgConnect = connectPgSimple(session);

import { getPgPool } from './db_postgresql/db_client_init.js';

app.use(session({
  store: new pgConnect({
    pool: getPgPool("kudinov_session_user", "jldGsH73fgu6hVQ5nlmf9Sd4fjs"),
    tableName:"session",
    createTableIfMissing: true
  }),
  secret: "Jho914fCs2FvCS548Fse6901Cg",
  resave: false,
  saveUninitialized: false,
  rolling: true,
  name:"sessionId",
  cookie: { 
    secure: true,
    maxAge: 2 * 60 * 60 * 1000,
    httpOnly: true
    }
}));

/////////////////////////////////////////////////////////

import { OrganizationModel } from './models/organization_model.js';
import { auth_service_host } from './db_postgresql/db_connection.js';

app.post('/json/organizations', (req, res, next)=>{

  if(req.session.admin_user && req.session.admin_password){
    next();
    return;
  }

  if(!(req.session.db_user) || !(req.session.db_password) || !(req.session.user_id) || !(req.session.role)){

    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify([]));

  } else {
    next();
  }

}, async (req, res)=>{

  const organizations = await got.post(`http://${auth_service_host}/entities`, {
      json: {
          role: 'organization',
          verified: true
      }
  }).json();

  let resultEmails = [];

  organizations.forEach(em=>{
      resultEmails.push(em.email);
  });

  const db_user = (req.session.db_user) ? req.session.db_user : req.session.admin_user;
  const db_password = (req.session.db_password) ? req.session.db_password : req.session.admin_password;
  
  const organizationModel = new OrganizationModel(db_user, db_password);

  const resultOrganizations = await organizationModel.getOrganizationsLocationAndOrganizationNames(resultEmails, req.body.district);

  res.setHeader('Content-Type', 'application/json');

  res.end(JSON.stringify(resultOrganizations));

});

/////////////////////////////////////////////////////////

import { adjudicatorRouter } from './routers/adjudicator_router.js';
import { adminRouter } from './routers/admin_router.js';
import { educationManagementRouter } from './routers/education_management_router.js';
import { organizationRouter } from './routers/organization_router.js';
import { participantRouter } from './routers/participant_router.js';

//////////////////////////////////////////////////////////

app.use('/accounts/admin', adminRouter);

//////////////////////////////////////////////////////////

app.use('/accounts/adjudicator', adjudicatorRouter);
app.use('/accounts/education_management', educationManagementRouter);
app.use('/accounts/organization', organizationRouter);
app.use('/accounts/participant', participantRouter);


import { contestModel } from './models/contest_model.js';

app.listen(PORT, async ()=>{
  
  console.log(`console: server started listening at ${(new Date(Date.now())).toISOString()}. Port: ${PORT}`);
  logger.log('info', `server started listening. Port: ${PORT}`);

  await contestModel.init();

});
