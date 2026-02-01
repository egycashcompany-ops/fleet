const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const car_violationsSchema = {

    car_code: { type: String },
    date_car: { type: Date },
    date_driver: { type: Date },
    driver: { type: String },
    violation_car: String,
    type: { type: String },
    num: { type: String },
    value_violationCar: { type: String },
    amount: { type: String },
    violation_driver: { type: String },
    total: { type: String },
    added_by: { type: String },
    deleted: { type: Number },
    deleted_date: { type: Date },
    deleted_by: { type: String },
    total_before_grievance: { type: String }
};

 let CarViolationsModel = mongoose.model('CarViolationsModel', car_violationsSchema, 'car_violations');

 module.exports = CarViolationsModel