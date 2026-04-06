
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { logger } from '../helpers/logger.js';
import { degrees, PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import { getPgPool } from '../db_postgresql/db_client_init.js';
import fontkit from '@pdf-lib/fontkit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
import { pathParser } from '../helpers/path_parser.js';

class DiplomaModel{

    static participant_template_data = fs.readFileSync(path.join(__dirname, '..', 'diploma_templates', 'participant.pdf'));
    static adjudicator_template_data = fs.readFileSync(path.join(__dirname, '..', 'diploma_templates', 'adjudicator.pdf'));
    static open_sans_bytes_font = fs.readFileSync(path.join(__dirname, '..', 'diploma_fonts', 'OpenSans-Regular.ttf'));

    constructor(){
        this.pool = getPgPool('contest_user', 'H7JcV5gl1c_cbm25c');
        this.diplomaDir = path.join(__dirname, '..', 'diploma_templates');
    }

    async createParticipantDiploma(name, surname, second_name, nomination, stage, status, id){
        try {
            
            let stage_msg = '';

            switch(stage){
                case 1:{
                    if(status == 'victory'){
                        stage_msg=  `За победу в школьном этапе`;
                    } else if(status == 'participant'){
                        stage_msg = `За участие в школьном этапе`;
                    }
                }break;
                case 2:{
                    if(status == 'victory'){
                        stage_msg = `За победу в районном этапе`;
                    } else if(status == 'participant'){
                        stage_msg = `За участие в районном этапе`;
                    }
                } break;
                case 3:{
                    if(status == 'victory'){
                        stage_msg = `За победу в краевом этапе`;
                    } else if(status == 'participant'){
                        stage_msg = `За участие в краевом этапе`;
                    }
                } break;
            }

            const pdfDoc = await PDFDocument.load(DiplomaModel.participant_template_data)

            pdfDoc.registerFontkit(fontkit);
            const openSansFont = await pdfDoc.embedFont(DiplomaModel.open_sans_bytes_font);

            // Get the first page of the document
            const pages = pdfDoc.getPages();
            const firstPage = pages[0];

            // Get the width and height of the first page
            const { width, height } = firstPage.getSize();

            // firstPage.drawText(stage_msg, {
            // x: (width / 2) - (((stage_msg.length * 8) / 2)),
            // y: height / 2 - 20,
            // size: 16,
            // font: openSansFont,
            // color: rgb(0,0,0)
            // })

            firstPage.drawText(`${surname} ${name} ${second_name}`, {
            x: (width / 2) - ((`${surname} ${name} ${second_name}`.length * 10) / 2) - 20,
            y: height / 2,
            size: 20,
            font: openSansFont,
            color: rgb(0, 0, 0)
            })

            // Serialize the PDFDocument to bytes (a Uint8Array)
            const pdfBytes = await pdfDoc.save();

            // return pdfBytes.toString('base64');

            fs.writeFileSync(path.join(__dirname, '..', 'public', 'diplomas', `participant_${stage}_${id}.pdf`), pdfBytes)

            return true;


            // Load a PDFDocument from the existing PDF bytes
        } catch (error) {
            logger.log('error', 'diploma_model.js createParticipantDiploma', error);
            
            return false;
        }
    }

    async createAdjudicatorDiploma(name, surname, second_name, stage, status, id){
        try {
            
            let stage_msg = 'Поздравляем!';

            // if(stage != 3){
                // stage_msg = ""
            // }

            if(stage == 1){
                stage_msg = 'Вы проходите на районный этап голосования!'
            } else if(stage == 2){
                stage_msg = 'Вы проходите на краевой этап голосования!'
            } else if(stage == 3){
                stage_msg = 'Вы прошли все этапы голосования!'
            }

            const pdfDoc = await PDFDocument.load(DiplomaModel.adjudicator_template_data)

            pdfDoc.registerFontkit(fontkit);
            const openSansFont = await pdfDoc.embedFont(DiplomaModel.open_sans_bytes_font);

            // Get the first page of the document
            const pages = pdfDoc.getPages();
            const firstPage = pages[0];

            // Get the width and height of the first page
            const { width, height } = firstPage.getSize();

            // firstPage.drawText(stage_msg, {
            // x: 5,
            // y: height / 2 + 200,
            // size: 20,
            // font: openSansFont,
            // color: rgb(0,0,0)
            // })

            // Draw a string of text diagonally across the first page
            firstPage.drawText(`${surname} ${name} ${second_name}`, {
            x: (width / 2) - ((`${surname} ${name} ${second_name}`.length * 10) / 2) - 20,
            y: height / 2 + 20,
            size: 20,
            font: openSansFont,
            color: rgb(0, 0, 0)
            })

            firstPage.drawText(`${stage_msg}`, {
                x: (width / 2) - ((`${stage_msg}`.length * 8) / 2) - 16,
                y: height / 2 - 25,
                size: 16,
                font: openSansFont,
                color: rgb(0, 0, 0)
            })

            // Serialize the PDFDocument to bytes (a Uint8Array)
            const pdfBytes = await pdfDoc.save();

            // return pdfBytes.toString('base64');

            fs.writeFileSync(path.join(__dirname, '..', 'public', 'diplomas', `adjudicator_${stage}_${id}.pdf`), pdfBytes);

            return true;

            // Load a PDFDocument from the existing PDF bytes
        } catch (error) {
            logger.log('error', 'diploma_model.js createAdjudicatorDiploma', error);
            
            return false;
        }
    }

	getDiplomaPath(role, id){

        const diploma_path_1 = pathParser.getDiplomaPath(role, 1, id);
        const diploma_path_2 = pathParser.getDiplomaPath(role, 2, id);
        const diploma_path_3 = pathParser.getDiplomaPath(role, 3, id);
        const diploma_path_4 = pathParser.getDiplomaPath(role, 4, id);

        let resultPath = false;

        if(diploma_path_4){

            resultPath = diploma_path_4;

        } else if(diploma_path_3){

            resultPath = diploma_path_3;

        } else if(diploma_path_2){

            resultPath = diploma_path_2;

        }else if(diploma_path_1){

            resultPath = diploma_path_1;

        }

        return resultPath;
    }


}

export const diplomaModel = new DiplomaModel();


