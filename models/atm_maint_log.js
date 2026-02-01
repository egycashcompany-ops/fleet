const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const atm_maint_logSchema = {

        bank: { type: String, require: false},
        mach_id: { type: String, require: false},
        name: { type: String, require: false},
        zone: { type: String, require: false},
        area: { type: String, require: false},
        open_time: { type: Date, require: false},
        close_time: { type: Date, require: false},
        leader: { type: String, require: false},
        ops_emp: { type: String, require: false},
        ops_emp2: { type: String, require: false},
        service_type: { type: String, require: false},
        notes: { type: String, require: false},
        reference_number: { type: String, require: false},
        end: { type: Number, require: false},
        status: { type: Number, require: false},
        deleted: { type: Number, require: false}

}

let Event8 = mongoose.model('Event8', atm_maint_logSchema, 'atm_maint_log');

module.exports = Event8