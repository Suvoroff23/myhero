

FROM node:22.13.0-alpine3.21

ARG USER_UID
ARG USER_GID
ARG CURRENT_USER=current_user

RUN addgroup -g ${USER_GID} ${CURRENT_USER} && adduser -u ${USER_UID} -D -H -G ${CURRENT_USER} ${CURRENT_USER}

WORKDIR /usr/src/app

COPY package.json package-lock.json ./

RUN npm install

COPY . .

RUN chown -R ${CURRENT_USER}:${CURRENT_USER} /usr/src/app

RUN chmod -R 500 /usr/src/app
RUN chmod 700 /usr/src/app
RUN chmod -R 700 /usr/src/app/logs

USER ${CURRENT_USER}

EXPOSE 8080

CMD [ "npm", "start" ]
