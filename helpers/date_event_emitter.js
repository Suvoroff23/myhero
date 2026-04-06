///
/// We use "setbigtimeout" module. See license text in licenses.txt. We don not pretend to be the author of this module (setbigtimeout)!
/// 

import { clearBigTimeout, setBigTimeout } from "setbigtimeout";

export class DateEventEmitter{

    _event_time_out_ids = [];

    /// YYYY-mm-dd hh:mm
    addEventListener(date_str, callback_fuction){

        try {

            /////////  only dates /////////

            const result_date = new Date(date_str);

            const duration = (result_date.getTime() - Date.now());

            if(duration < 0){
                throw Error('The time has passed!');
            }

            const time_out_id = setBigTimeout(callback_fuction, duration);

            setBigTimeout(()=>{
                this._event_time_out_ids.splice(this._event_time_out_ids.indexOf(time_out_id), 1);
            }, duration);

            this._event_time_out_ids.push(time_out_id);

            return time_out_id;

        } catch (error) {
            return -1;
        }

    }

    removeAllEventListeners(){

        for (const time_out_id of this._event_time_out_ids) {
            clearBigTimeout(time_out_id);
        }

        this._event_time_out_ids = [];

    }

    removeListener(time_out_id){

        const time_out_id_index = this._event_time_out_ids.indexOf(time_out_id);

        if(time_out_id_index == -1){
            return;
        }

        this._event_time_out_ids.splice(time_out_id_index, 1);

        clearBigTimeout(time_out_id);
    }

}
