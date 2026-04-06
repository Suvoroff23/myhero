// ssl sertificate is required
import { SMTPClient } from 'emailjs';
import { logger } from '../helpers/logger.js';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const mail = 'kpd.rus@mail.ru';
const mailPassword = 'ApDcXNrdgNab6ScxHBxC';

const client = new SMTPClient({
	user: mail,
	password: mailPassword,
	// host: 'localhost',
  // port: 8083,
	// ssl: true,
  host: 'smtp.mail.ru',
  port: 465,
  ssl: true,
});



class MailModel{

    async sendRegistrationCode(email, code){

      try {

        const options = {
          from: mail,
          to: email,
          cc: email,
          subject: 'Платформа "Мой герой"',
          attachment:[
            {
              data: `<html>
              <h2>Ваш адрес электронной почты был введен при регистрации на платформе "Мой герой".</h2>
              <h2>Если это не вы вводили ваш адрес электронной почты, то просто проигнорируйте данное письмо!</h2>
              <hr />
              <h1>Ваш код регистрации: <strong>${code}</strong></h1>
              </html>`,
              alternative: true
            }
          ],
          
        };

        const resultMessage = await client.sendAsync(
          options
        );

        if(resultMessage){
          return true;
        }else{
          return false;
        }

      } catch (error) {
        logger.log('error', 'mail_model.js sendRegistrationCode', error);
        return false;
      }
    }

    async sendConfirmRegistration(email, password, role){

      let roleMsg = 'Пользователь платформы!';
      switch(role){
        case 'participant':
          roleMsg = "Участника";
          break;
        case 'organization':
          roleMsg = 'Образовательной организации';
          break;
        case 'education_management':
          roleMsg = 'Управления образования';
          break;
        case 'adjudicator':
          roleMsg = 'члена жюри';
          break;
      }

      try {

        const options = {
          from: mail,
          to: email,
          cc: mail,
          subject: 'Платформа "Мой герой"',
          attachment:[
            {
              data: `<html>
              <h2>Вы зарегистрировались на платформе "Мой герой" в качестве ${roleMsg}</h2>
              <hr />
              <h1>Ваш логин: <strong>${email}</strong></h1>
              <h1>Ваш пароль: <strong>${password}</strong></h1>
              </html>`,
              alternative: true
            }
          ],
          
        };

        const resultMessage = await client.sendAsync(
          options
        );

        if(resultMessage){
          return true;
        }else{
          return false;
        }

      } catch (error) {
        logger.log('error', 'mail_model.js sendConfirmRegistration', error);
        return false;
      }
    }

    async sendRestoreAccessCode(email, code){

      try {

        const options = {
          from: mail,
          to: email,
          cc: email,
          subject: 'Платформа "Мой герой"',
          attachment:[
            {
              data: `<html>
              <h2>Ваш адрес электронной почты был введен при восстановлении пароля на платформе "Мой герой"</h2>
              <h2>Если это не вы вводили ваш адрес электронной почты, то просто проигнорируйте данное письмо</h2>
              <hr />
              <h1>Ваш код восстановления пароля: <strong>${code}</strong></h1>
              </html>`,
              alternative: true
            }
          ],
          
        };

        const resultMessage = await client.sendAsync(
          options
        );

        if(resultMessage){
          return true;
        }else{
          return false;
        }

      } catch (error) {
        logger.log('error', 'mail_model.js sendRegistrationCode', error);
        return false;
      }
    }

    async sendDiploma(email, role, msg, stage, id){
      try {
        
        const options = {
          from: mail,
          to: email,
          cc: email,
          subject: 'Платформа "Мой герой"',
          headers: { 'Precedence':'bulk'},
          attachment:[
            {
              data: `<html>
              <h2>Грамота от платформы "Мой герой"</h2>
              <hr />
              <h4>${msg}</h4>
              </html>`,
              alternative: true
            },
            { path: path.join(__dirname, '..', 'public', 'diplomas', `${role}_${stage}_${id}.pdf`), type: 'application/pdf', name: 'diploma.pdf' },
          ],
          
        };

        const resultMessage = await client.sendAsync(
          options
        );

        if(resultMessage){
          return true;
        }else{
          return false;
        }

      } catch (error) {
        logger.log('error', 'mail_model.js sendDiploma', error);
      }
    }

    async sendMessageToAdmin(email, name, msg){
      try {

        const options = {
          from: mail,
          to: mail,
          cc: mail,
          subject: 'Сообщение от пользователя платформы',
          attachment:[
            {
              data: `<html>
              <h2>Электронный адрес пользователя "${name}" для связи: ${email}</h2>
              <hr />
              <h4>Сообщение:</h4>
              <p>
                ${msg}
              </p>
              </html>`,
              alternative: true
            }
          ],
          
        };

        const resultMessage = await client.sendAsync(
          options
        );

        if(resultMessage){
          return true;
        }else{
          return false;
        }

      } catch (error) {
        logger.log('error', 'mail_model.js sendMessageToAdmin', error);
        return false;
      }
    }

}

export const mailModel= new MailModel();

