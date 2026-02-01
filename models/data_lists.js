const { Int32 } = require('mongodb');
const mongoose = require('mongoose');

const contractorSchema = {

  currencys: { type: Array, require: false},
  company_branches: { type: Array, require: false},
  department: { type: Array, require: false},
  sub_department: { type: Array, require: false},
  employee_titles: { type: Array, require: false},

  fleet_destinations: { type: Array, require: false},
  fleet_works: { type: Array, require: false},
  fleet_spare_parts: { type: Array, require: false},
  fleet_ops_tybe: { type: Array, require: false},
  
    carTypes: [
    {
      fm_car_type: { type: String, required: true },
      fm_car_maint: { type: String, required: false, default: '' }
    },
  ],
  yellow_alarm: { type: String, require: false },
  red_alarm: { type: String, require: false }

}

let DataLists = mongoose.model('DataLists', contractorSchema, 'data_lists');

module.exports = DataLists;