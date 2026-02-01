const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const absenceSchema = {

    employee_id: { type: String, require: false},
    reson: { type: String, require: false},
    from: { type: Date, require: false},
    to: { type: Date, require: false},
    notes: { type: String, require: false},
    department: { type: String, require: false},

    added_by: { type: String, require: false},
    added_date: { type: Date, require: false},
    deleted_by: { type: String, require: false},
    deleted_date: { type: Date, require: false},
    deleted: { type: Number, require: false}

}

let AbsenceEvent = mongoose.model('AbsenceEvent', absenceSchema, 'absence');

module.exports = AbsenceEvent