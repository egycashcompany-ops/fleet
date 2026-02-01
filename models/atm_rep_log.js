const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const atm_rep_logSchema = {

        bank: { type: String, require: false},
        mach_id: { type: String, require: false},
        name: { type: String, require: false},
        zone: { type: String, require: false},
        area: { type: String, require: false},
        open_time: { type: Date, require: false},
        close_time: { type: Date, require: false},
        schedule_time: { type: String, require: false},
        leader: { type: String, require: false},
        ops_emp: { type: String, require: false},
        ops_emp2: { type: String, require: false},
        service_type: { type: String, require: false},
        end: { type: Number, require: false},
        status: { type: Number, require: false},
        deleted: { type: Number, require: false}

}

let Event_atm_rep_log = mongoose.model('Event_atm_rep_log', atm_rep_logSchema, 'atm_rep_log');

module.exports = Event_atm_rep_log