
import { logger } from './logger.js';
import pg_pkg from 'pg';
const { escapeLiteral } = pg_pkg;

class ArrayParserToDbString{

    parseArrayToDbString(array, isInt = false){
        
        try {

            let resultArrayQueryStr = 'ARRAY [';
            array.forEach(element => {
                if(isInt){
                    resultArrayQueryStr += `${element},`;
                }
                else{
                    
                    resultArrayQueryStr += `${escapeLiteral(element)},`;
                }
            });

            if(array.length > 0){
                resultArrayQueryStr = resultArrayQueryStr.slice(0, -1);
            }

            resultArrayQueryStr += `]`;

            if(resultArrayQueryStr == ']'){
                return false;
            }

            return resultArrayQueryStr;            
           
        } catch (error) {
            logger.log('error','ArrayParserToDbString parseToDbString');
            return false;
        }
 
    }

}

export const arrayParserToDbString = new ArrayParserToDbString();
export const parseArrayToDbString = arrayParserToDbString.parseArrayToDbString;
