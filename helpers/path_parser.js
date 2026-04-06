

import fs from 'fs';
import mime from 'mime-types';

import { fileURLToPath } from 'url';
import path, { dirname } from 'path';
import { logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class PathParser{

    getMediaPathsOfParticipantById(id){

        try {

            let resultsContentMedias = [];
            let main_media = {
                path: false,
                mimeType: false
            };
            let i = 0;

            const dirExists = fs.existsSync(path.join(__dirname, '..', 'public','medias', 'participants', `participant_${id}`));

            if(!dirExists){
                return {
                    mainMedia: false,
                    contentMedias: false
                };
            }

            fs.readdirSync(path.join(__dirname, '..', 'public','medias', 'participants', `participant_${id}`)).forEach(file => {
                
                if(path.basename(file).includes('main')){

                    main_media.path = `/medias/participants/participant_${id}/` + path.basename(file);
                    main_media.mimeType = mime.lookup(path.basename(file)).split('/')[0];

                } else{

                    resultsContentMedias[i] = {
                        path: `/medias/participants/participant_${id}/` + path.basename(file),
                        mimeType: mime.lookup(path.basename(file)).split('/')[0]
                    };
                    i++;
                }

              });
            
            return {
                mainMedia: main_media,
                contentMedias: (resultsContentMedias.length > 0) ? resultsContentMedias : false
            };
            
        } catch (error) {
            logger.log('error','helpers path_parser.js getMediaPathsOfParticipantById error', error);
            return false;
        }
    }

    getMediaPathOfEventById(id){

        try {

            let main_media = {
                path: false,
                mimeType: false
            };

            fs.readdirSync(path.join(__dirname, '..', 'public','medias', 'events')).forEach(file => {
                
                if(path.basename(file).includes(`event_${id}`)){

                    main_media.path = `/medias/events/` + path.basename(file);
                    main_media.mimeType = mime.lookup(path.basename(file)).split('/')[0];

                }

              });
            
            return main_media;
            
        } catch (error) {
            logger.log('error','helpers path_parser.js getMediaPathOfEventById error', error);
            return false;
        }
    }

    getMediaPathOfCodexById(id){
        try {

            let main_media = {
                path: false,
                mimeType: false
            };

            fs.readdirSync(path.join(__dirname, '..', 'public','medias', 'codex')).forEach(file => {
                
                if(path.basename(file).includes(`codex_${id}`)){

                    main_media.path = `/medias/codex/` + path.basename(file);
                    main_media.mimeType = mime.lookup(path.basename(file)).split('/')[0];

                }

              });
            
            return main_media;
            
        } catch (error) {
            logger.log('error','helpers path_parser.js getMediaPathOfCodexById error', error);
            return false;
        }
    }

    getMediaPathOfOrganizationLogoById(id){
        try {

            let main_media = {
                path: false,
                mimeType: false
            };

            fs.readdirSync(path.join(__dirname, '..', 'public','medias', 'organizations')).forEach(file => {
                
                if(path.basename(file).includes(`logo_${id}`)){

                    main_media.path = `/medias/organizations/` + path.basename(file);
                    main_media.mimeType = mime.lookup(path.basename(file)).split('/')[0];

                }

              });
            
            return main_media;
            
        } catch (error) {
            logger.log('error','helpers path_parser.js getMediaPathOfOrganizationLogoById error', error);
            return false;
        }
    }

    getUploadedFilePaths(mimeType = ''){
        try {

            let results = [];

            fs.readdirSync(path.join(__dirname, '..', 'public','medias', 'uploaded')).forEach(file => {
                
                if(mimeType != ''){

                    if(mimeType ==  mime.lookup(path.basename(file)).split('/')[0]){

                        results.push({
                            path: '/medias/uploaded/' + path.basename(file),
                            mimeType: mime.lookup(path.basename(file)).split('/')[0]
                        });

                    }

                } else{

                    results.push({
                        path: '/medias/uploaded/' + path.basename(file),
                        mimeType: mime.lookup(path.basename(file)).split('/')[0]
                    });

                }

              });
            
            return results;
            
        } catch (error) {
            logger.log('error','helpers path_parser.js getUploadedFilePaths error', error);
            return false;
        }
    }

    getDiplomaPath(role, stage, id){
        try {
            
            let resultPath = false;

            fs.readdirSync(path.join(__dirname, '..', 'public', 'diplomas')).forEach(file=>{
                if(file.includes(`${role}_${stage}_${id}.pdf`)){
                    resultPath = "/diplomas/" + path.basename(file);
                }
            });

            return resultPath;

        } catch (error) {
            logger.log('error', 'getDiplomaPath', error);
            return false;
        }
    }

}

export const pathParser = new PathParser();
