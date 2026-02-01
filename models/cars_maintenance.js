const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const CarsMaintenanceSchema = {

    in_date: { type: String, require: false },
    out_date: { type: String, require: false },
    car_code: { type: String, require: false },
    driver: { type: String, require: false },
    driver2: { type: String, require: false },
    destination: { type: String, require: false },
    works: { type: String, require: false },
    spare_parts: { type: Array, require: false },
    notes: { type: String, require: false },
    counter: { type: String, require: false },
    added_by: { type: String, require: false },
    added_date: { type: Date, require: false },
    out_by: { type: String, require: false },
    deleted: { type: Number, require: false },
    deleted_by: { type: String, require: false },
    deleted_date: { type: Date, require: false }
}

let EventCarsMaintenance = mongoose.model('CarsMaintenance', CarsMaintenanceSchema, 'car_maintenance');

module.exports = EventCarsMaintenance;