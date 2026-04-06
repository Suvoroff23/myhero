import * as fs from 'fs';
import * as path from 'path';

import { logger } from './logger.js';

import mime from 'mime-types';

import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


class FileManager{

    constructor(){
        this.participantsMediaDir = path.join(__dirname, "..", "public", "medias", "participants");
        this.eventsMediaDir = path.join(__dirname, "..", "public", "medias", "events");
        this.codexMediaDir = path.join(__dirname, "..", "public", "medias", "codex");
        this.organizationsMediaDir = path.join(__dirname, "..", "public", "medias", "organizations");
        this.uploadedDir = path.join(__dirname, "..", "public", "medias", "uploaded");
    }

    static allowedContentTypeList = ['image','video'];

    static isFileValid(fileName){
        try{

            const type = mime.lookup(fileName).split('/')[0];

            if(FileManager.allowedContentTypeList.includes(type)){
            
                return true
            
            } else if(mime.lookup(fileName).split('/')[1] == 'pdf'){

                return true;

            }

            return false;

        }catch(error){
            logger.log('error', 'file_manager.js isFileValid', error);
            
            return false;
        }
    }

    //////////       start participants          //////////////

    addAllParticipantsMedias(id, mainMedia, contentMedias){
        try {
            
            if(!id){
                return false;
            }

            //////////////////////////////

            if(mainMedia){
                if(Object.hasOwn(mainMedia, 'originalFilename')){
                    if(mainMedia.originalFilename != ''){
                        
                        if(!FileManager.isFileValid(mainMedia.originalFilename)){
                            return false;
                        }

                        const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);
            
                        if(!fs.existsSync(resultPath)){
                            fs.mkdirSync(resultPath);
                        }
            
                        const contentMedia = mainMedia;
            
                        const dataContentMedia = fs.readFileSync(contentMedia.path);
                        
                        const extNameContentMedia = path.extname(contentMedia.originalFilename);
            
                        fs.writeFileSync(path.join(resultPath, `participant_${id}_main${extNameContentMedia}`), dataContentMedia);
            
                        fs.rmSync(contentMedia.path);
                    }
                }
            }

            //////////////////////////////

            if(contentMedias){
                if(Object.hasOwn(contentMedias, 'originalFilename')){

                    if(contentMedias.originalFilename != ''){

                        if(!FileManager.isFileValid(contentMedias.originalFilename)){
                            return false;
                        }

                        const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);
        
                        if(!fs.existsSync(resultPath)){
                            fs.mkdirSync(resultPath);
                        }
        
                        const contentMedia = contentMedias;
        
                        const dataContentMedia = fs.readFileSync(contentMedia.path);
                        
                        const extNameContentMedia = path.extname(contentMedia.originalFilename);
        
                        fs.writeFileSync(path.join(resultPath, `participant_${id}_index_${0}${extNameContentMedia}`), dataContentMedia);
        
                        fs.rmSync(contentMedia.path);

                    }


                } else if(Object.hasOwn(contentMedias, 'length')){

                    if(contentMedias.length == 0){
                        return;
                    }
    
                    const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);
    
                    if(!fs.existsSync(resultPath)){
                        fs.mkdirSync(resultPath);
                    }
    
                    for (let index = 0; index < contentMedias.length; index++) {

                        if(Object.hasOwn(contentMedias[index], 'originalFilename')){
                            if(contentMedias[index].originalFilename != ''){

                                if(!FileManager.isFileValid(contentMedias[index].originalFilename)){
                                    return false;
                                }

                                const contentMedia = contentMedias[index];
            
                                const dataContentMedia = fs.readFileSync(contentMedia.path);
                                
                                const extNameContentMedia = path.extname(contentMedia.originalFilename);
                
                                fs.writeFileSync(path.join(resultPath, `participant_${id}_index_${index}${extNameContentMedia}`), dataContentMedia);
                
                                fs.rmSync(contentMedia.path);


                            }
                        }
                    }

                }
            }

            return true;

        } catch (error) {
            logger.log('error','helpers FileManager addAllTourObjectMedias error', error);
            return false;
        }
    }

    removeParticipantMediasDir(id){
        try {

            fs.rm(path.join(this.participantsMediaDir, `participant_${id}`), { force:true, recursive: true },(error)=>{
                if(error){
                    logger.log('error','helper FileManager removeParticipantMediasDir rmdir error', error);
                }
            });

            return true;
            
        } catch (error) {
            logger.log('error','helpers FileManager removeParticipantMediasDir error', error);
            return false;
        }
    }

    updateParticipantMainMedia(id, mainMedia){
        try {
            
            if(!id){
                return false;
            }

            //////////////////////////////

            if(mainMedia){
                if(!Object.hasOwn(mainMedia, 'originalFilename')){

                    return false;
                }

                if(mainMedia.originalFilename == ''){

                    return false;

                }else if(!FileManager.isFileValid(mainMedia.originalFilename)){
                    return false;
                }

            }

            const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            fs.readdirSync(path.join(this.participantsMediaDir, `participant_${id}`)).forEach((file)=>{
                if(path.basename(file).includes(`main`)){
                    fs.rmSync(path.join(this.participantsMediaDir, `participant_${id}`, path.basename(file)));
                }
            });

            const contentMedia = mainMedia;

            const dataContentMedia = fs.readFileSync(contentMedia.path);
            
            const extNameContentMedia = path.extname(contentMedia.originalFilename);

            fs.writeFileSync(path.join(resultPath, `participant_${id}_main${extNameContentMedia}`), dataContentMedia);

            fs.rmSync(contentMedia.path);

            return fs.existsSync(path.join(resultPath, `participant_${id}_main${extNameContentMedia}`));

        } catch (error) {
            logger.log('error','helpers FileManager updateParticipantMainMedia error', error);
            return false;
        }
    }

    updateParticipantContentMedias(id, contentMedias){
        try {

            if(!id){
                return false;
            }

            //////////////////////////////

            if(contentMedias){
                if(Object.hasOwn(contentMedias, 'originalFilename')){

                    if(contentMedias.originalFilename == ''){
                        return false;
                    }else if(!FileManager.isFileValid(contentMedias.originalFilename)){
                        return false;
                    }

                } else if(!Object.hasOwn(contentMedias, 'length')){
                    return false;
                }

            } else{
                return false;
            }

            const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            fs.readdirSync(path.join(this.participantsMediaDir, `participant_${id}`)).forEach((file)=>{
                if(path.basename(file).includes(`index`)){
                    fs.rmSync(path.join(this.participantsMediaDir, `participant_${id}`, path.basename(file)));
                }
            });

            if(Object.hasOwn(contentMedias, 'originalFilename')){

                if(contentMedias.originalFilename != ''){

                    if(!FileManager.isFileValid(contentMedias.originalFilename)){
                        return false;
                    }

                    const contentMedia = contentMedias;

                    const dataContentMedia = fs.readFileSync(contentMedia.path);
                    
                    const extNameContentMedia = path.extname(contentMedia.originalFilename);

                    fs.writeFileSync(path.join(resultPath, `participant_${id}_index_${0}${extNameContentMedia}`), dataContentMedia);

                    fs.rmSync(contentMedia.path);

                }


            } else if(Object.hasOwn(contentMedias, 'length')){

                if(contentMedias.length == 0){
                    return;
                }

                const resultPath = path.join(this.participantsMediaDir, `participant_${id}`);

                if(!fs.existsSync(resultPath)){
                    fs.mkdirSync(resultPath);
                }

                for (let index = 0; index < contentMedias.length; index++) {

                    if(Object.hasOwn(contentMedias[index], 'originalFilename')){

                        if(contentMedias[index].originalFilename != ''){

                            if(!FileManager.isFileValid(contentMedias[index].originalFilename)){
                                return false;
                            }

                            const contentMedia = contentMedias[index];

                            const dataContentMedia = fs.readFileSync(contentMedia.path);
                            
                            const extNameContentMedia = path.extname(contentMedia.originalFilename);
            
                            fs.writeFileSync(path.join(resultPath, `participant_${id}_index_${index}${extNameContentMedia}`), dataContentMedia);
            
                            fs.rmSync(contentMedia.path);
                        }

                    }
                }

            }

            return true;
            
        } catch (error) {
            logger.log('error','helpers FileManager updateParticipantContentMedias error', error);
            return false;
        }
    }


    //////////       end participants          //////////////

    //////////       start events              //////////////

    addEvent(id, media){
        try {
            
            if(!id){
                return false;
            }

            if(!media){
                return false;
            }

            if(!Object.hasOwn(media, 'originalFilename')){

                return false;
            }

            if(media.originalFilename == ''){
                return false;
            }else if(!FileManager.isFileValid(media.originalFilename)){
                return false;
            }

            const resultPath = path.join(this.eventsMediaDir);
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            const contentMedia = media;

            const dataContentMedia = fs.readFileSync(contentMedia.path);
            
            const extNameContentMedia = path.extname(contentMedia.originalFilename);

            fs.writeFileSync(path.join(resultPath, `event_${id}${extNameContentMedia}`), dataContentMedia);

            fs.rmSync(contentMedia.path);

            return fs.existsSync(path.join(resultPath, `event_${id}${extNameContentMedia}`));

        } catch (error) {
            logger.log('error', 'helpers file_manager.js addEvent', error);
            return false;
        }
    }

    removeEvent(id){
        try {

            fs.readdirSync(path.join(this.eventsMediaDir)).forEach((file)=>{
                if(path.basename(file).includes(`event_${id}`)){
                    fs.rmSync(path.join(this.eventsMediaDir, path.basename(file)));
                }
            });

            return true;
            
        } catch (error) {
            logger.log('error', 'helpers file_manager.js removeEvent', error);
            return false;
        }
    }

    updateEvent(id, media){
        if(this.removeEvent(id)){
            return this.addEvent(id, media);
        }

        return false;
    }
   
    //////////        end events               //////////////
    
    /////////         start codex              //////////////


    addCodex(id, media){
        try {
            
            if(!id){
                return false;
            }

            if(!media){
                return false;
            }

            if(!Object.hasOwn(media, 'originalFilename')){
                return false;
            }

            if(media.originalFilename == ''){
                return false;
            } else if(!FileManager.isFileValid(media.originalFilename)){
                return false;
            }

            const resultPath = path.join(this.codexMediaDir);
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            const contentMedia = media;

            const dataContentMedia = fs.readFileSync(contentMedia.path);
            
            const extNameContentMedia = path.extname(contentMedia.originalFilename);

            fs.writeFileSync(path.join(resultPath, `codex_${id}${extNameContentMedia}`), dataContentMedia);

            fs.rmSync(contentMedia.path);

            return fs.existsSync(path.join(resultPath, `codex_${id}${extNameContentMedia}`));

        } catch (error) {
            logger.log('error', 'helpers file_manager.js addCodex', error);
            return false;
        }
    }

    removeCodex(id){
        try {

            fs.readdirSync(path.join(this.codexMediaDir)).forEach((file)=>{
                if(path.basename(file).includes(`codex_${id}`)){
                    fs.rmSync(path.join(this.codexMediaDir, path.basename(file)));
                }
            });

            return true;
            
        } catch (error) {
            logger.log('error', 'helpers file_manager.js removeCodex', error);
            return false;
        }
    }

    updateCodex(id, media){
        if(this.removeCodex(id)){
            return this.addCodex(id, media);
        }

        return false;
    }

    /////////         end codex               ///////////////

    /////////         start organization      ///////////////

    addOrganizationLogo(id, media){
        try {
            
            if(!id){
                return false;
            }

            if(!media){
                return false;
            }

            if(!Object.hasOwn(media, 'originalFilename')){
                return false;
            }

            if(media.originalFilename == ''){
                return false;
            } else if(!FileManager.isFileValid(mainMedia.originalFilename)){
                return false;
            }

            const resultPath = this.organizationsMediaDir;
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            const contentMedia = media;

            const dataContentMedia = fs.readFileSync(contentMedia.path);
            
            const extNameContentMedia = path.extname(contentMedia.originalFilename);

            fs.writeFileSync(path.join(resultPath, `logo_${id}${extNameContentMedia}`), dataContentMedia);

            fs.rmSync(contentMedia.path);

            return fs.existsSync(path.join(resultPath, `logo_${id}${extNameContentMedia}`));

        } catch (error) {
            logger.log('error', 'helpers file_manager.js addOrganizationLogo', error);
            return false;
        }
    }

    removeOrganizationLogo(id){
        try {

            fs.readdirSync(path.join(this.organizationsMediaDir)).forEach((file)=>{
                if(path.basename(file).includes(`logo_${id}`)){
                    fs.rmSync(path.join(this.organizationsMediaDir, path.basename(file)));
                }
            });

            return true;
            
        } catch (error) {
            logger.log('error', 'helpers file_manager.js removeOrganizationLogo', error);
            return false;
        }
    }

    updateOrganizationLogo(id, media){
        if(this.removeOrganizationLogo(id)){
            return this.addOrganizationLogo(id, media);
        }

        return false;
    }

    /////////         end organization         ///////////////

    ////////          start uploaded           ///////////////

    addUploaded(file){
        try {
            
            if(!file){
                return false;
            }

            if(!Object.hasOwn(file, 'originalFilename')){
                return false;
            }

            if(file.originalFilename == ''){
                return false;
            } else if(!FileManager.isFileValid(file.originalFilename)){
                return false;
            }

            const resultPath = this.uploadedDir;
    
            if(!fs.existsSync(resultPath)){
                fs.mkdirSync(resultPath);
            }

            const contentMedia = file;

            const dataContentMedia = fs.readFileSync(contentMedia.path);
            
            const extNameContentMedia = path.extname(contentMedia.originalFilename);

            const files = fs.readdirSync(resultPath);

            fs.writeFileSync(path.join(resultPath, `file_${files.length}${extNameContentMedia}`), dataContentMedia);

            fs.rmSync(contentMedia.path);

            return fs.existsSync(path.join(resultPath, `file_${files.length}${extNameContentMedia}`));

        } catch (error) {
            logger.log('error', 'helpers file_manager.js addUploaded', error);
            return false;
        }
    }

    removeUploaded(fileName){
        try {
            
            fs.rmSync(path.join(this.uploadedDir, fileName), {force: true});

            return true;

        } catch (error) {
            logger.log('error', 'helpers file_manager.js removeUploaded', error);
            return false;
        }
    }

}

export const fileManager = new FileManager();