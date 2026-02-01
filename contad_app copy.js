const express = require('express');
const session = require('express-session');
const multer = require("multer");
const app = express();
const db = require('./config/database');
const moment = require('moment-timezone');
const bodyParser = require('body-parser');

const Event = require('./models/transactions.js');
const DataLists = require('./models/data_lists.js');
const Event_fleet = require('./models/fleet.js');
const Event_it_products = require('./models/it_products.js');
const Event_it_receipts = require('./models/it_receipts.js');
const Event_atm = require('./models/atm.js');
const Event_atm_rep_log = require('./models/atm_rep_log.js');
const Event_atm_maint_log = require('./models/atm_maint_log.js');
const Emp = require('./models/emp.js');

const EventUserStatus = require('./models/user_status.js');
const EventUserLogin = require('./models/user_login.js');
const EventBanks = require('./models/banks_contract.js');
const EventBank_Branches = require('./models/bank_branches.js');

const ejs = require('ejs');
const { Int32 } = require('mongodb');
const { result, isEmpty } = require('lodash');
const { contains, event, data } = require('jquery');
const os = require('os');

app.set('view engine', 'ejs');

// Session Configuration
app.use(session({
  secret: 'your-secret-key', // Replace with your secret key
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true if using HTTPS
}));

// Server Run
app.listen(6060, function () {
  console.log('server is running');
});

app.use(express.static(__dirname + '/views'));
app.use(express.static('public'));
app.use(express.static('files'));
app.use(express.static('routes'));
app.use(express.static('node_modules'));
app.use(express.urlencoded({ extended: true }));

// Increase limit for JSON body parsing
app.use(express.json({ limit: '50mb' }));  // Default is 100kb, here it's set to 10MB
app.use(express.urlencoded({ extended: true, limit: '50mb' })); // For URL-encoded data

// Increase limit for JSON and URL-encoded bodies
app.use(bodyParser.json({ limit: '50mb' }));  // JSON request bodies up to 50MB
app.use(bodyParser.urlencoded({ extended: true, limit: '50mb' }));  // URL-encoded bodies up to 50MB


// Middleware to check if user is logged in
function checkAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  res.redirect('/login');
}

app.get('/home', (req, res) => {
  console.log("Home Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {
      res.render('events/index', {
        user_data: check_session[0]
      });
    }
  });
});

app.post('/home', (req, res) => {
  console.log("Home Post");

  const user = req.session.user;
  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  // لحد ما نحل المشكلة بتاعت الـ Time Out
  EventUserStatus.updateOne({ status: 1, user: "pola" }, { $set: { "status": 0, "logout_time": Date.now() } })
    .then(result => {
      req.session.destroy(err => {
        if (err) {
          return res.redirect('/home');
        }
        res.clearCookie('connect.sid');
        res.redirect('/login');
      });
    });
});

app.get('/', (req, res) => {
  console.log("/ Get");

  if (req.session.user) {
    res.redirect('/home');
  } else {
    res.redirect('/login');
  }
});

app.get('/login', (req, res) => {
  console.log("Login Get");

  if (req.session.user) {
    res.redirect('/home');
  } else {
    res.render('events/login', { pass: 1 });
  }
});


app.post('/login', (req, res) => {
  console.log("Login Post");
  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  EventUserLogin.find({ user_name: req.body.username_up }, (err, session) => {
    if (session.length == 1) {
      if (session[0].password == req.body.Password_up) {
        EventUserStatus.find({ user: req.body.username_up, status: 1 }, (err, check_session) => {
          if (check_session.length == 0) {
            req.session.user = {
              username: req.body.username_up,
              privilege: session[0].privilege
            };

            let newEventUserStatus = new EventUserStatus({
              user: req.body.username_up,
              status: 1,
              login_time: Date.now(),
              logout_time: null,
              computer_name: computerName,
              homedir: dir,
              type: type,
              privilege: session[0].privilege

            });

            newEventUserStatus.save()
              .then((result) => {
                res.redirect('/home');
              })
              .catch((err) => {
                console.log(err);
              });
          } else {

            res.render('events/login', { pass: 3 });
          }
        });
      } else {
        res.render('events/login', { pass: 0 });
      }
    } else {
      res.render('events/login', { pass: 2 });
    }
  });
});



// ============== main_ops Get ============== main_ops Get ==============
// ============== main_ops Get ============== main_ops Get ==============
// Other routes remain the same
// Add the rest of your routes here...

app.get('/main_ops', (req, res) => {
  console.log("main_ops Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();
      const formattedToday = new Date(today.toLocaleDateString('sv-SE'));
      Event.find({
        $or: [
          { rec_date: formattedToday, type: "يومي" },
          { del_date: formattedToday, type: "محصنة", status: 2 }
        ],
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
          EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
            EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code:1, "area":1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
              const bankNames = bank.map(bank => bank.bank_name_ops);
              const areas = [...new Set(branche.map(b => b.area))];
              // console.log(branche);
              // console.log(bankNames);
              
              // console.log(formattedToday);
              res.render('events/main_ops', {
                banks: bankNames,
                branches: branche,
                area: areas,
                cars : car,
                transactions_data: transaction_data,
                data_Lists: data_List,
                user_data: check_session[0]
              });
            });
          });
        });
      });
      });
    } else {
      res.redirect('/login');
    }
  });
});


// ============== main_ops post ============== main_ops post ==============
// ============== main_ops post ============== main_ops post ==============

app.post('/main_ops', (req, res) => {

  console.log("main_ops Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.multi_currency != "on") {
    let newEvent = new Event({

      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "يومي",
      currencies: [`${req.body.currency1}`],
      values: [`${(req.body.contractValue).replace(/[^0-9\.]/g, '')}`],
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: "",
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('main_ops');
      })
      .catch((err) => {
        console.log(err);
      })
  }


  const currency_Array = [req.body.currency1, req.body.currency2, req.body.currency3, req.body.currency4, req.body.currency5, req.body.currency6, req.body.currency7, req.body.currency8, req.body.currency9, req.body.currency10, req.body.currency11, req.body.currency12, req.body.currency13, req.body.currency14, req.body.currency15, req.body.currency16, req.body.currency17];
  const contractValue_Array = [req.body.contractValue, req.body.contractValue2, req.body.contractValue3, req.body.contractValue4, req.body.contractValue5, req.body.contractValue6, req.body.contractValue7, req.body.contractValue8, req.body.contractValue9, req.body.contractValue10, req.body.contractValue11, req.body.contractValue12, req.body.contractValue13, req.body.contractValue14, req.body.contractValue15, req.body.contractValue16, req.body.contractValue17];

  const currency_Array_cont = [];
  const contractValue_Array_cont = [];

  for (t = 0; t < contractValue_Array.length; t++) {
    if (contractValue_Array[t] != "" && contractValue_Array[t] != null) {
      currency_Array_cont.push(currency_Array[t]);
      contractValue_Array_cont.push(contractValue_Array[t].replace(/[^0-9\.]/g, ''));
    }

  }


  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.shipmentType != null && req.body.multi_currency == "on") {
    let newEvent = new Event({
      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "يومي",
      currencies: currency_Array_cont,
      values: contractValue_Array_cont,
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: "",
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('main_ops');
      })
      .catch((err) => {
        console.log(err);
      })
  }

  // console.log(currency_Array_cont);
  // console.log(contractValue_Array_cont);


  const id = req.body._id_up;
  const id2 = req.body.up_id;
  // console.log(id);.


  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit != "on") {

    console.log(req.body);
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": req.body.currency_edit1,
          "values": (req.body.contractValue_edit).replace(/[^0-9\.]/g, ''),
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes
        }
      })
        .then(result => { res.redirect('main_ops'); });
    

  }


  const currency_Array_edit = [req.body.currency_edit1, req.body.editcurrency2, req.body.editcurrency3, req.body.editcurrency4, req.body.editcurrency5, req.body.editcurrency6, req.body.editcurrency7, req.body.editcurrency8, req.body.editcurrency9, req.body.editcurrency10, req.body.editcurrency11, req.body.editcurrency12, req.body.editcurrency13, req.body.editcurrency14, req.body.editcurrency15, req.body.editcurrency16, req.body.editcurrency17];
  const contractValue_Array_edit = [req.body.contractValue_edit, req.body.editcontractValue2, req.body.editcontractValue3, req.body.editcontractValue4, req.body.editcontractValue5, req.body.editcontractValue6, req.body.editcontractValue7, req.body.editcontractValue8, req.body.editcontractValue9, req.body.editcontractValue10, req.body.editcontractValue11, req.body.editcontractValue12, req.body.editcontractValue13, req.body.editcontractValue14, req.body.editcontractValue15, req.body.editcontractValue16, req.body.editcontractValue17];

  const currency_Array_edit_cont = [];
  const contractValue_Array_edit_cont = [];


  for (t = 0; t < contractValue_Array_edit.length; t++) {
    if (contractValue_Array_edit[t] != "" && contractValue_Array_edit[t] != null) {
      currency_Array_edit_cont.push(currency_Array_edit[t]);
      contractValue_Array_edit_cont.push(contractValue_Array_edit[t].replace(/[^0-9\.]/g, ''));
    }

  }

  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit == "on") {

    console.log(req.body);

    
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": currency_Array_edit_cont,
          "values": contractValue_Array_edit_cont,
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit
        }
      })
        .then(result => { res.redirect('main_ops'); });
    

  }

  if (req.body.deleted_dock == 1) {
    // console.log(req.body);
    Event.updateOne({ _id: id }, { $set: { "deleted": 1 , "deleted_user":req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('main_ops'); });

  }

  console.log(req.body.shipment__type);
  if (req.body.up_received == 1 && req.body.shipment__type == "يومي") {
    console.log("received_date يومي");
    Event.updateOne({ _id: id2 }, { $set: { "received": 0 , "received_user":"", "received_date": null, "status": 0 } })
    .then(result => { res.redirect('main_ops'); });
} else if (req.body.up_received == 1 && req.body.shipment__type == "محصنة") {
    console.log("received_date محصنة");
    Event.updateOne({ _id: id2 }, { $set: { "received": 0 , "received_user":"", "received_date": null, "status": 3 } })
      .then(result => { res.redirect('main_ops'); });

  } else if (req.body.up_received == 0) {
    console.log("user_name_rec");
    Event.updateOne({ _id: id2 }, { $set: { "received": 1 , "received_user":req.body.user_name_rec, "received_date": Date.now(), "status": 1 } })
      .then(result => { res.redirect('main_ops'); });

  }

});



// ============== Reports Get ============== Reports Get ==============
// ============== Reports Get ============== Reports Get ==============

app.get('/reports', (req, res) => {

  console.log("Reports Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {
      var today = new Date();
      // var options = { year: 'numeric', month: 'numeric', day: 'numeric' };
      // var todayString = today.toLocaleDateString('en-CA');
      // console.log( today.toLocaleDateString('sv-SE') );


      Event.aggregate([
        {
          $match: {
            trans_date: {
              $gte: new Date(today.toLocaleDateString('sv-SE')),
              $lte: new Date(today.toLocaleDateString('sv-SE')),
            }
          }
        },
        {
          $group: {
            _id: {
              currency: "$currency",
              main_bank: "$main_bank"
              // trans_date: "$trans_date"
            },
            amount: {
              $sum: "$value"
            }
          }
        }
      ]).exec(function (err, transaction_data) {

        console.log(transaction_data);
        res.render('events/reports', {
          transactions_data: transaction_data,
          user_data: check_session[0]
        });

      })
    }

  });
});




app.post('/reports', (req, res) => {

  console.log("reports Post");

  const computerName = os.hostname();
  const type = os.type();

  EventUserStatus.updateOne({ status: 1, computer_name: computerName, type: type }, { $set: { "status": 0, "logout_time": Date.now() } })
    .then(result => { res.redirect('/reports'); });

});



// ============== mohsana Get ============== mohsana Get ==============
// ============== mohsana Get ============== mohsana Get ==============


app.get('/mohsana', (req, res) => {
  console.log("mohsana Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();
      const formattedToday = new Date(today.toLocaleDateString('sv-SE'));
      Event.find({
        
           type: "محصنة" ,
           status : { $ne: 1 },
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
          EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
            EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code:1, area:1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
              const bankNames = bank.map(bank => bank.bank_name_ops);
              const areas = [...new Set(branche.map(b => b.area))];
              // console.log(branche);
              // console.log(bankNames);
              
              // console.log(formattedToday);
              res.render('events/mohsana', {
                banks: bankNames,
                branches: branche,
                area: areas,
                cars : car,
                transactions_data: transaction_data,
                data_Lists: data_List,
                user_data: check_session[0]
              });
            });
          });
        });
      });
      });
    } else {
      res.redirect('/login');
    }
  });
});


// ============== mohsana post ============== mohsana post ==============
// ============== mohsana post ============== mohsana post ==============

app.post('/mohsana', (req, res) => {

  console.log("mohsana Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.multi_currency != "on") {
    let newEvent = new Event({

      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: [`${req.body.currency1}`],
      values: [`${(req.body.contractValue).replace(/[^0-9\.]/g, '')}`],
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }


  const currency_Array = [req.body.currency1, req.body.currency2, req.body.currency3, req.body.currency4, req.body.currency5, req.body.currency6, req.body.currency7, req.body.currency8, req.body.currency9, req.body.currency10, req.body.currency11, req.body.currency12, req.body.currency13, req.body.currency14, req.body.currency15, req.body.currency16, req.body.currency17];
  const contractValue_Array = [req.body.contractValue, req.body.contractValue2, req.body.contractValue3, req.body.contractValue4, req.body.contractValue5, req.body.contractValue6, req.body.contractValue7, req.body.contractValue8, req.body.contractValue9, req.body.contractValue10, req.body.contractValue11, req.body.contractValue12, req.body.contractValue13, req.body.contractValue14, req.body.contractValue15, req.body.contractValue16, req.body.contractValue17];

  const currency_Array_cont = [];
  const contractValue_Array_cont = [];

  for (t = 0; t < contractValue_Array.length; t++) {
    if (contractValue_Array[t] != "" && contractValue_Array[t] != null) {
      currency_Array_cont.push(currency_Array[t]);
      contractValue_Array_cont.push(contractValue_Array[t].replace(/[^0-9\.]/g, ''));
    }

  }


  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.shipmentType != null && req.body.multi_currency == "on") {
    let newEvent = new Event({
      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: currency_Array_cont,
      values: contractValue_Array_cont,
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }

  // console.log(currency_Array_cont);
  // console.log(contractValue_Array_cont);


  const id = req.body._id_up;
  const id2 = req.body.up_id;
  // console.log(id);.


  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit != "on") {

    console.log(req.body);
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": req.body.currency_edit1,
          "values": (req.body.contractValue_edit).replace(/[^0-9\.]/g, ''),
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes
        }
      })
        .then(result => { res.redirect('mohsana'); });
    

  }


  const currency_Array_edit = [req.body.currency_edit1, req.body.editcurrency2, req.body.editcurrency3, req.body.editcurrency4, req.body.editcurrency5, req.body.editcurrency6, req.body.editcurrency7, req.body.editcurrency8, req.body.editcurrency9, req.body.editcurrency10, req.body.editcurrency11, req.body.editcurrency12, req.body.editcurrency13, req.body.editcurrency14, req.body.editcurrency15, req.body.editcurrency16, req.body.editcurrency17];
  const contractValue_Array_edit = [req.body.contractValue_edit, req.body.editcontractValue2, req.body.editcontractValue3, req.body.editcontractValue4, req.body.editcontractValue5, req.body.editcontractValue6, req.body.editcontractValue7, req.body.editcontractValue8, req.body.editcontractValue9, req.body.editcontractValue10, req.body.editcontractValue11, req.body.editcontractValue12, req.body.editcontractValue13, req.body.editcontractValue14, req.body.editcontractValue15, req.body.editcontractValue16, req.body.editcontractValue17];

  const currency_Array_edit_cont = [];
  const contractValue_Array_edit_cont = [];


  for (t = 0; t < contractValue_Array_edit.length; t++) {
    if (contractValue_Array_edit[t] != "" && contractValue_Array_edit[t] != null) {
      currency_Array_edit_cont.push(currency_Array_edit[t]);
      contractValue_Array_edit_cont.push(contractValue_Array_edit[t].replace(/[^0-9\.]/g, ''));
    }

  }

  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit == "on") {

    console.log(req.body);

    
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": currency_Array_edit_cont,
          "values": contractValue_Array_edit_cont,
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit
        }
      })
        .then(result => { res.redirect('mohsana'); });
    

  }

  if (req.body.deleted_dock == 1) {
    // console.log(req.body);
    Event.updateOne({ _id: id }, { $set: { "deleted": 1 , "deleted_user":req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('mohsana'); });

  }

  if (req.body.up_received == 1) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 0 } })
      .then(result => { res.redirect('mohsana'); });

  } else if (req.body.up_received == 0) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 1 } })
      .then(result => { res.redirect('mohsana'); });

  }

});



// ============== receive_mohsana Get ============== receive_mohsana Get ==============
// ============== receive_mohsana Get ============== receive_mohsana Get ==============


app.get('/receive_mohsana', (req, res) => {
  console.log("receive_mohsana Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();
      const formattedToday = new Date(today.toLocaleDateString('sv-SE'));
      Event.find({
        
           type: "محصنة" ,
           status: { $nin: [1, 2, 3] },
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
            EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
              EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code:1, area:1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
                const bankNames = bank.map(bank => bank.bank_name_ops);
                const areas = [...new Set(branche.map(b => b.area))];
                // console.log(branche);
                // console.log(bankNames);
                
                // console.log(formattedToday);
                res.render('events/receive_mohsana', {
                  banks: bankNames,
                  branches: branche,
                  area: areas,
                  cars : car,
                  transactions_data: transaction_data,
                  data_Lists: data_List,
                  user_data: check_session[0]
              });
            });
          });
        });
      });
      });
    } else {
      res.redirect('/login');
    }
  });
});


// ============== receive_mohsana post ============== receive_mohsana post ==============
// ============== receive_mohsana post ============== receive_mohsana post ==============

app.post('/receive_mohsana', (req, res) => {

  console.log("receive_mohsana Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.multi_currency != "on") {
    let newEvent = new Event({

      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: [`${req.body.currency1}`],
      values: [`${(req.body.contractValue).replace(/[^0-9\.]/g, '')}`],
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('receive_mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }


  const currency_Array = [req.body.currency1, req.body.currency2, req.body.currency3, req.body.currency4, req.body.currency5, req.body.currency6, req.body.currency7, req.body.currency8, req.body.currency9, req.body.currency10, req.body.currency11, req.body.currency12, req.body.currency13, req.body.currency14, req.body.currency15, req.body.currency16, req.body.currency17];
  const contractValue_Array = [req.body.contractValue, req.body.contractValue2, req.body.contractValue3, req.body.contractValue4, req.body.contractValue5, req.body.contractValue6, req.body.contractValue7, req.body.contractValue8, req.body.contractValue9, req.body.contractValue10, req.body.contractValue11, req.body.contractValue12, req.body.contractValue13, req.body.contractValue14, req.body.contractValue15, req.body.contractValue16, req.body.contractValue17];

  const currency_Array_cont = [];
  const contractValue_Array_cont = [];

  for (t = 0; t < contractValue_Array.length; t++) {
    if (contractValue_Array[t] != "" && contractValue_Array[t] != null) {
      currency_Array_cont.push(currency_Array[t]);
      contractValue_Array_cont.push(contractValue_Array[t].replace(/[^0-9\.]/g, ''));
    }

  }


  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.shipmentType != null && req.body.multi_currency == "on") {
    let newEvent = new Event({
      main_bank: req.body.mainBank,
      receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: currency_Array_cont,
      values: contractValue_Array_cont,
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('receive_mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }

  // console.log(currency_Array_cont);
  // console.log(contractValue_Array_cont);


  const id = req.body._id_up;
  const id2 = req.body.up_id;
  // console.log(id);.


  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit != "on") {

    console.log(req.body);
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": req.body.currency_edit1,
          "values": (req.body.contractValue_edit).replace(/[^0-9\.]/g, ''),
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit,
          "treasurer_receive" : "",
          "treasurer_receive2" : req.body.user_name_del,
          "treasurer_receive_date" : Date.now(),
          "bag" : req.body.bag_count,
          "cartoon" : req.body.cartoon_count,
          "box" : req.body.box_count,
          "bag_seals" : req.body.bag_barcodes,
          "box_seals" : req.body.box_barcodes,
          "receipt_num" : req.body.receipt_number,
          "status" : 2 

        }
      })
        .then(result => { res.redirect('receive_mohsana'); });
    

  }


  const currency_Array_edit = [req.body.currency_edit1, req.body.editcurrency2, req.body.editcurrency3, req.body.editcurrency4, req.body.editcurrency5, req.body.editcurrency6, req.body.editcurrency7, req.body.editcurrency8, req.body.editcurrency9, req.body.editcurrency10, req.body.editcurrency11, req.body.editcurrency12, req.body.editcurrency13, req.body.editcurrency14, req.body.editcurrency15, req.body.editcurrency16, req.body.editcurrency17];
  const contractValue_Array_edit = [req.body.contractValue_edit, req.body.editcontractValue2, req.body.editcontractValue3, req.body.editcontractValue4, req.body.editcontractValue5, req.body.editcontractValue6, req.body.editcontractValue7, req.body.editcontractValue8, req.body.editcontractValue9, req.body.editcontractValue10, req.body.editcontractValue11, req.body.editcontractValue12, req.body.editcontractValue13, req.body.editcontractValue14, req.body.editcontractValue15, req.body.editcontractValue16, req.body.editcontractValue17];

  const currency_Array_edit_cont = [];
  const contractValue_Array_edit_cont = [];


  for (t = 0; t < contractValue_Array_edit.length; t++) {
    if (contractValue_Array_edit[t] != "" && contractValue_Array_edit[t] != null) {
      currency_Array_edit_cont.push(currency_Array_edit[t]);
      contractValue_Array_edit_cont.push(contractValue_Array_edit[t].replace(/[^0-9\.]/g, ''));
    }

  }

  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit == "on") {

    console.log(req.body);

    
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": currency_Array_edit_cont,
          "values": contractValue_Array_edit_cont,
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit,
          "treasurer_receive" : "",
          "treasurer_receive2" : req.body.user_name_del,
          "treasurer_receive_date" : Date.now(),
          "bag" : req.body.bag_count,
          "cartoon" : req.body.cartoon_count,
          "box" : req.body.box_count,
          "bag_seals" : req.body.bag_barcodes,
          "box_seals" : req.body.box_barcodes,
          "receipt_num" : req.body.receipt_number,
          "status" : 2 
        }
      })
        .then(result => { res.redirect('receive_mohsana'); });
    

  }

  if (req.body.deleted_dock == 1) {
    // console.log(req.body);
    Event.updateOne({ _id: id }, { $set: { "deleted": 1 , "deleted_user":req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('receive_mohsana'); });

  }

  if (req.body.up_received == 1) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 0 } })
      .then(result => { res.redirect('receive_mohsana'); });

  } else if (req.body.up_received == 0) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 1 } })
      .then(result => { res.redirect('receive_mohsana'); });

  }

});


// ============== deliver_mohsana Get ============== deliver_mohsana Get ==============
// ============== deliver_mohsana Get ============== deliver_mohsana Get ==============


app.get('/deliver_mohsana', (req, res) => {
  console.log("deliver_mohsana Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();
      const formattedToday = new Date(today.toLocaleDateString('sv-SE'));
      Event.find({
        
           type: "محصنة" ,
           status: { $nin: [0, 1, 3] },
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
            EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
              EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code:1, area:1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
                const bankNames = bank.map(bank => bank.bank_name_ops);
                const areas = [...new Set(branche.map(b => b.area))];
                // console.log(branche);
                // console.log(bankNames);
                
                // console.log(formattedToday);
                res.render('events/deliver_mohsana', {
                  banks: bankNames,
                  branches: branche,
                  area: areas,
                  cars : car,
                  transactions_data: transaction_data,
                  data_Lists: data_List,
                  user_data: check_session[0]
              });
            });
          });
        });
      });
      });
    } else {
      res.redirect('/login');
    }
  });
});


// ============== deliver_mohsana post ============== deliver_mohsana post ==============
// ============== deliver_mohsana post ============== deliver_mohsana post ==============

app.post('/deliver_mohsana', (req, res) => {

  console.log("deliver_mohsana Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.multi_currency != "on") {
    let newEvent = new Event({

      main_bank: req.body.mainBank,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: [`${req.body.currency1}`],
      values: [`${(req.body.contractValue).replace(/[^0-9\.]/g, '')}`],
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('deliver_mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }


  const currency_Array = [req.body.currency1, req.body.currency2, req.body.currency3, req.body.currency4, req.body.currency5, req.body.currency6, req.body.currency7, req.body.currency8, req.body.currency9, req.body.currency10, req.body.currency11, req.body.currency12, req.body.currency13, req.body.currency14, req.body.currency15, req.body.currency16, req.body.currency17];
  const contractValue_Array = [req.body.contractValue, req.body.contractValue2, req.body.contractValue3, req.body.contractValue4, req.body.contractValue5, req.body.contractValue6, req.body.contractValue7, req.body.contractValue8, req.body.contractValue9, req.body.contractValue10, req.body.contractValue11, req.body.contractValue12, req.body.contractValue13, req.body.contractValue14, req.body.contractValue15, req.body.contractValue16, req.body.contractValue17];

  const currency_Array_cont = [];
  const contractValue_Array_cont = [];

  for (t = 0; t < contractValue_Array.length; t++) {
    if (contractValue_Array[t] != "" && contractValue_Array[t] != null) {
      currency_Array_cont.push(currency_Array[t]);
      contractValue_Array_cont.push(contractValue_Array[t].replace(/[^0-9\.]/g, ''));
    }

  }


  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.shipmentType != null && req.body.multi_currency == "on") {
    let newEvent = new Event({
      main_bank: req.body.mainBank,
      receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: "",
      from_name: req.body.fromBranch,
      to_code: "",
      to_name: req.body.toBranch,
      type: "محصنة",
      currencies: currency_Array_cont,
      values: contractValue_Array_cont,
      area: req.body.shipment_area,
      notes: req.body.shipment_notes,
      leader1: req.body.teamLeader,
      spe1_1: "",
      spe1_2: "",
      driver1: "",
      car_num1: req.body.shipmentType,
      treasurer_receive: "",
      treasurer_receive2: "",
      treasurer_receive_date: null,
      treasurer_delivery: "",
      treasurer_delivery_date: null,
      vault_no: null,
      Rack_no: null,
      bag: null,
      cartoon: null,
      box: null,
      input_date: Date.now(),
      status: 0,
      bag_seals: [],
      box_seals: [],
      del_date: req.body.mohDate,
      leader2: "",
      spe2_1: "",
      spe2_2: "",
      driver2: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2:""
    });

    newEvent.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('deliver_mohsana');
      })
      .catch((err) => {
        console.log(err);
      })
  }

  // console.log(currency_Array_cont);
  // console.log(contractValue_Array_cont);


  const id = req.body._id_up;
  const id2 = req.body.up_id;
  // console.log(id);.


  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit != "on") {

    console.log(req.body);
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": req.body.currency_edit1,
          "values": (req.body.contractValue_edit).replace(/[^0-9\.]/g, ''),
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit,
          "treasurer_receive" : "",
          "treasurer_receive2" : req.body.user_name_del,
          "treasurer_receive_date" : Date.now(),
          "bag" : req.body.bag_count,
          "cartoon" : req.body.box_count,
          "box" : req.body.cartoon_count,
          "bag_seals" : req.body.bag_barcodes,
          "box_seals" : req.body.box_barcodes,
          "receipt_num" : req.body.receipt_number,
          "status" : 2 

        }
      })
        .then(result => { res.redirect('deliver_mohsana'); });
    

  }


  const currency_Array_edit = [req.body.currency_edit1, req.body.editcurrency2, req.body.editcurrency3, req.body.editcurrency4, req.body.editcurrency5, req.body.editcurrency6, req.body.editcurrency7, req.body.editcurrency8, req.body.editcurrency9, req.body.editcurrency10, req.body.editcurrency11, req.body.editcurrency12, req.body.editcurrency13, req.body.editcurrency14, req.body.editcurrency15, req.body.editcurrency16, req.body.editcurrency17];
  const contractValue_Array_edit = [req.body.contractValue_edit, req.body.editcontractValue2, req.body.editcontractValue3, req.body.editcontractValue4, req.body.editcontractValue5, req.body.editcontractValue6, req.body.editcontractValue7, req.body.editcontractValue8, req.body.editcontractValue9, req.body.editcontractValue10, req.body.editcontractValue11, req.body.editcontractValue12, req.body.editcontractValue13, req.body.editcontractValue14, req.body.editcontractValue15, req.body.editcontractValue16, req.body.editcontractValue17];

  const currency_Array_edit_cont = [];
  const contractValue_Array_edit_cont = [];


  for (t = 0; t < contractValue_Array_edit.length; t++) {
    if (contractValue_Array_edit[t] != "" && contractValue_Array_edit[t] != null) {
      currency_Array_edit_cont.push(currency_Array_edit[t]);
      contractValue_Array_edit_cont.push(contractValue_Array_edit[t].replace(/[^0-9\.]/g, ''));
    }

  }

  if (id != null && id != "" && req.body.deleted_dock == 0 && req.body.multi_currencyedit == "on") {

    console.log(req.body);

    
      Event.updateOne({ _id: id }, {
        $set: {
          "main_bank": req.body.mainBank_edit00,
          "from_name": req.body.fromBranch_edit,
          "to_name": req.body.toBranch_edit,
          "currencies": currency_Array_edit_cont,
          "values": contractValue_Array_edit_cont,
          "leader1": req.body.teamLeader_edit,
          "rec_date": req.body.shipmentDate_edit,
          "del_date": req.body.mohDate_edit,
          "car_num1": req.body.shipmentType_edit,
          "area": req.body.shipment_area_edit,
          "notes": req.body.shipment_notes_edit,
          "treasurer_receive" : "",
          "treasurer_receive2" : req.body.user_name_del,
          "treasurer_receive_date" : Date.now(),
          "bag" : req.body.bag_count,
          "cartoon" : req.body.box_count,
          "box" : req.body.cartoon_count,
          "bag_seals" : req.body.bag_barcodes,
          "box_seals" : req.body.box_barcodes,
          "receipt_num" : req.body.receipt_number,
          "status" : 2 
        }
      })
        .then(result => { res.redirect('deliver_mohsana'); });
    

  }

  if (req.body.deleted_dock == 1) {
    // console.log(req.body);
    Event.updateOne({ _id: id }, { $set: { "deleted": 1 , "deleted_user":req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('deliver_mohsana'); });

  }

  if (req.body.up_received == 1) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 0 } })
      .then(result => { res.redirect('deliver_mohsana'); });

  } else if (req.body.up_received == 0) {
    // console.log("111111111111");
    Event.updateOne({ _id: id2 }, { $set: { "received": 1 } })
      .then(result => { res.redirect('deliver_mohsana'); });

  }

});



// ============== data_edit Get ============== data_edit Get ==============
// ============== data_edit Get ============== data_edit Get ==============

app.get('/data_edit', (req, res) => {

  console.log("data_edit Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event.find({ type: "تسليم محصنة" }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          res.render('events/data_edit', {
            transactions_data: transaction_data,
            data_Lists: data_List,
            user_data: check_session[0]
          });
        })
      })
    } else {
      res.redirect('/login');
    }
  });

});


// ============== data_edit Post ============== data_edit Post ==============
// ============== data_edit Post ============== data_edit Post ==============

app.post('/data_edit', (req, res) => {

  console.log("data_edit Post");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;


  DataLists.find({}).then(result => {
    result.forEach((arrObj) => {

      if (req.body.checkment1 == 1) {

        if ((arrObj.main_banks).includes(req.body.mainBank_new)) {
          console.log("البنك موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "main_banks": req.body.mainBank_new } })
            .then(result => { res.redirect('/data_edit'); });
        }
      }

      if (req.body.checkment2 == 1) {

        if ((arrObj.bank_branches).includes(req.body.newBranch)) {
          console.log("البنك موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "bank_branches": req.body.newBranch } })
            .then(result => { res.redirect('/data_edit'); });
        }
      }


      if (req.body.checkment3 == 1) {

        if ((arrObj.currencys).includes(req.body.currency_new)) {
          console.log("البنك موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "currencys": req.body.currency_new } })
            .then(result => { res.redirect('/data_edit'); });
        }
      }

      if (req.body.checkment7 == 1) {

        if ((arrObj.bank_branches).includes(req.body.delete_Bran)) {
          console.log("البنك موجود قبل كدا");
          DataLists.updateOne({ _id: arrObj._id.toString() }, { $pull: { "bank_branches": req.body.delete_Bran } })
            .then(result => { res.redirect('/data_edit'); });
        } else {
          console.log("البنك مش موجود");
          // DataLists.updateOne({ _id: arrObj._id.toString() }, {  $push: {"currencys": req.body.currency_new } })
          // .then(result => { res.redirect('/data_edit'); });
          res.redirect('/data_edit');
        }
      }


    })
  })
});


// ============== tashghela Get ============== tashghela Get ==============
// ============== tashghela Get ============== tashghela Get ==============

app.get('/tashghela', (req, res) => {

  console.log("tashghela Get");

  const user = req.session.user;

var today = new Date();
      const datetimex = new Date();
      const currentDate = datetimex.getFullYear() + "-"
        + (datetimex.getMonth() + 1).toString().padStart(2, '0') + "-"
        + datetimex.getDate().toString().padStart(2, '0') + "T00:00:00.000Z";
        const tomorrow = new Date(currentDate);
        tomorrow.setDate(today.getDate() + 1);

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event.find({
        status: { $nin: [1, 3] },
  deleted: 0,
  $or: [
    { type: "يومي", rec_date: tomorrow  },
    { type: "محصنة", del_date: tomorrow  }
  ]
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
       
        Emp.find({work_status: 0, deleted: 0, ops: 0, department: 'المهندسين'}).exec(function (err, emps) {
  if (err) return next(err);

  const getTwoPartName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName.trim().split(' ').slice(0, 2).join(' ');
};

const leaders = emps
  .filter(emp => emp.leader === 1)
  .map(emp => getTwoPartName(emp.employee_name));

const specialists = emps
  .filter(emp => emp.employee_title === 'اخصائي نقل اموال')
  .map(emp => getTwoPartName(emp.employee_name));

// الكل بدون تكرار
const allNames = [...new Set([...leaders, ...specialists])];

const specialistsOnly = allNames.filter(name => specialists.includes(name) && !leaders.includes(name));
const leadersOnly = allNames.filter(name => leaders.includes(name) && !specialists.includes(name));
const both = allNames.filter(name => leaders.includes(name) && specialists.includes(name));

// استخراج الأسماء المعينة في الجدول
const assignedNames = transaction_data.flatMap(trx => [
  getTwoPartName(trx.leader1),
  getTwoPartName(trx.leader2),
  getTwoPartName(trx.spe1_1),
  getTwoPartName(trx.spe1_2),
  getTwoPartName(trx.spe2_1),
  getTwoPartName(trx.spe2_2),
]).filter(Boolean); // يشيل القيم الفارغة أو undefined

console.log(emps);

res.render('events/tashghela', {
  transactions_data: transaction_data,
  emp_data: emps,
  user_data: check_session[0],
  leadersOnly,
  specialistsOnly,
  both,
  assignedNames
});

});




      })
    } else {
      res.redirect('/login');
    }
  });
});

// ============== tashghela Post ============== tashghela Post ==============
// ============== tashghela Post ============== tashghela Post ==============

app.post('/tashghela', (req, res) => {

  console.log("tashghela Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event.find({}).sort({ input_date: -1 }).exec(function (err, transaction_data) {
       
        Emp.find({}).exec(function (err, emps) {
  if (err) return next(err);

  const getTwoPartName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  return fullName.trim().split(' ').slice(0, 2).join(' ');
};

const leaders = emps
  .filter(emp => emp.leader === 1)
  .map(emp => getTwoPartName(emp.employee_name));

const specialists = emps
  .filter(emp => emp.employee_title === 'اخصائي نقل اموال')
  .map(emp => getTwoPartName(emp.employee_name));

// الكل بدون تكرار
const allNames = [...new Set([...leaders, ...specialists])];

const specialistsOnly = allNames.filter(name => specialists.includes(name) && !leaders.includes(name));
const leadersOnly = allNames.filter(name => leaders.includes(name) && !specialists.includes(name));
const both = allNames.filter(name => leaders.includes(name) && specialists.includes(name));

// استخراج الأسماء المعينة في الجدول
const assignedNames = transaction_data.flatMap(trx => [
  getTwoPartName(trx.leader1),
  getTwoPartName(trx.leader2),
  getTwoPartName(trx.spe1_1),
  getTwoPartName(trx.spe1_2),
  getTwoPartName(trx.spe2_1),
  getTwoPartName(trx.spe2_2),
]).filter(Boolean); // يشيل القيم الفارغة أو undefined


res.render('events/tashghela', {
  transactions_data: transaction_data,
  emp_data: emps,
  user_data: check_session[0],
  leadersOnly,
  specialistsOnly,
  both,
  assignedNames
});

});




      })
    } else {
      res.redirect('/login');
    }
  });
});

// ============== fleet Get ============== fleet Get ==============
// ============== fleet Get ============== fleet Get ==============

app.get('/fleet', (req, res) => {

  console.log("fleet Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {
        DataLists.find({}).exec(function (err, data_List) {
          // console.log(data_List);
          res.render('events/fleet', {
            cars: car,
            data_Lists: data_List,
            user_data: check_session[0]
          });
        })
      })
    } else {
      res.redirect('/login');
    }
  });
});


// ============== fleet Post ============== fleet Post ==============
// ============== fleet Post ============== fleet Post ==============

app.post('/fleet', (req, res) => {

  console.log("fleet Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.cars_type_up != null && req.body.car_code_up != null && req.body.plate_num_up != null && req.body.chassis_num_up != null && req.body.motor_num_up != null && req.body.joining_date_up != null && req.body.expiry_date_up != null && req.body.tarkhees_up != null && req.body.company_branches != null && req.body.company_branches != null) {
    let newEvent3 = new Event_fleet({
      car_type: req.body.cars_type_up,
      car_code: req.body.car_code_up,
      plate_num: req.body.plate_num_up,
      chassis_num: req.body.chassis_num_up,
      motor_num: req.body.motor_num_up,
      joining_date: req.body.joining_date_up,
      expiry_date: req.body.expiry_date_up,
      licens: req.body.tarkhees_up,
      branch: req.body.company_branches,
      department: "",
      deleted: 0
    });

    newEvent3.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('fleet');
      })
      .catch((err) => {
        console.log(err);
      })
  }

  const id = req.body._id_up;
  const id2 = req.body.up_id;
  // console.log(id);.


  if (id != null && id != "" && req.body.deleted_dock == 0) {

    Event_fleet.updateOne({ _id: id }, {
      $set: {
        "car_type": req.body.cars_type_edit,
        "car_code": req.body.car_code_edit,
        "plate_num": req.body.plate_num_edit,
        "chassis_num": req.body.chassis_num_edit,
        "motor_num": req.body.motor_num_edit,
        "joining_date": req.body.joining_date_edit,
        "expiry_date": req.body.expiry_date_edit,
        "licens": req.body.tarkhees_edit,
        "branch": req.body.company_branches_edit
      }
    })
      .then(result => { res.redirect('fleet'); });

  }

  if (id != null && id != "" && req.body.deleted_dock == 1) {

    Event_fleet.updateOne({ _id: id }, {
      $set: {
        "deleted": 1
      }
    })
      .then(result => { res.redirect('fleet'); });

  }

  // Event_fleet.updateMany({},{$set : {"deleted":0}} , {upsert:true}).then(result => { res.redirect('fleet'); });

});


// ============== cars_log Get ============== cars_log Get ==============
// ============== cars_log Get ============== cars_log Get ==============

app.get('/cars_log', (req, res) => {

  console.log("cars_log Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {
        DataLists.find({}).exec(function (err, data_List) {
          // console.log(data_List);
          res.render('events/cars_log', {
            cars: car,
            data_Lists: data_List,
            user_data: check_session[0]
          });
        })
      })
    } else {
      res.redirect('/login');
    }
  });
});


// ============== one_car:_id Get ============== one_car Get:_id ==============
// ============== one_car:_id Get ============== one_car Get:_id ==============

app.get('/one_car', (req, res) => {

  console.log("one_car Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {
        DataLists.find({}).exec(function (err, data_List) {
          // console.log(data_List);
          res.render('events/one_car', {
            cars: car,
            data_Lists: data_List,
            user_data: check_session[0]
          });
        })
      })
    } else {
      res.redirect('/one_car');
    }
  });
});



// ============== it_products Get ============== it_products Get ==============
// ============== it_products Get ============== it_products Get ==============

app.get('/it_products', (req, res) => {

  console.log("it_products Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();




      Event_it_products.aggregate([
        { $match: { deleted: "0" } },
        {
          $group: {
            _id: "$model",  // Group by model
            total: { $sum: 1 },  // Count total documents per model
            taken_1: {
              $sum: {
                $cond: [{ $eq: ["$taken", "1"] }, 1, 0]  // Count where taken is 1
              }
            },
            taken_0: {
              $sum: {
                $cond: [{ $eq: ["$taken", "0"] }, 1, 0]  // Count where taken is 0
              }
            }
          }
        }
      ]).sort({ _id: 1 }).exec(function (err, product_data_num) {

        console.log(product_data_num);
        Event_it_products.find({ deleted: "0" }).sort({ model: 1 }).exec(function (err, product_data) {
          // console.log(data_List);
          // console.log(product_data);
          res.render('events/it_products', {
            product_data_nums: product_data_num,
            products_data: product_data,
            user_data: check_session[0]
          });
        })

      })



    } else {
      res.redirect('/login');
    }
  });
});



// ============== it_products Post ============== it_products Post ==============
// ============== it_products Post ============== it_products Post ==============

app.post('/it_products', (req, res) => {

  console.log("it_products Post");

  if (req.body.validation_test == "0") {

    let newEvent4 = new Event_it_products({
      brand: req.body.brand,
      model: req.body.model,
      sn: req.body.serial_no,
      st: req.body.service_tag,
      description: req.body.description,
      type: req.body.type,
      vendor: req.body.vendor,
      warranty_date: req.body.warranty_date,
      added_date: req.body.added_date,
      taken: 0,
      back: 0,
      deleted: 0,
      price: req.body.price,
      user_name: req.body.user_name,
    });

    newEvent4.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('it_products');
      })
      .catch((err) => {
        console.log(err);
      })

  }

  const id = req.body._id_up;
  console.log(id);

  if (id != null && id != "" && req.body.deleted_dock == 0) {

    Event_it_products.updateOne({ _id: id }, {
      $set: {
        "brand": req.body.Brand0000,
        "model": req.body.Model0000,
        "sn": req.body.Serial_No0000,
        "st": req.body.Service_Tag0000,
        "description": req.body.Description0000,
        "type": req.body.Type0000,
        "vendor": req.body.Vendor0000,
        "warranty_date": req.body.Warranty_Date0000,
        "added_date": req.body.Price0000,
      }
    })
      .then(result => { res.redirect('it_products'); });

  }

  if (id != null && id != "" && req.body.deleted_dock == 1) {
    console.log("deleted_dock");
    Event_it_products.updateOne({ _id: id }, {
      $set: {
        "deleted": 1
      }
    })
      .then(result => { res.redirect('it_products'); });

  }


});




// ============== Vault 1 Get ============== Vault 1 Get ==============
// ============== Vault 1 Get ============== Vault 1 Get ==============

app.get('/vault1', (req, res) => {

  console.log("vault1 Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Event_it_products.find({}).exec(function (err, product_data) {
        // console.log(data_List);
        console.log(product_data);
        res.render('events/vault1', {
          products_data: product_data,
          user_data: check_session[0]
        });
      })

    } else {
      res.redirect('/login');
    }
  });
});


var mach_arr_not_found = [];
// ============== ATM_Replenishment Get ============== ATM_Replenishment Get ==============
// ============== ATM_Replenishment Get ============== ATM_Replenishment Get ==============

app.get('/atm_replenishment', (req, res) => {
  // 

  console.log("ATM Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  // const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      const datetime = new Date();
      const currentDate = datetime.getFullYear() + "-"
        + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
        + datetime.getDate().toString().padStart(2, '0') + "T00:00:00.000Z";

      Event_atm_rep_log.find({ open_time: { $gte: currentDate }, deleted: 0 }).sort({ area: -1 }).exec(function (err, mach_rep) {
        // console.log(data_List);
        // console.log(product_data);
        res.render('events/atm_replenishment', {
          machs_rep: mach_rep,
          user_data: check_session[0],
          machs_arr_not_found: mach_arr_not_found
        });
      })

    } else {
      res.redirect('/login');
    }
    setInterval(clear_arr, 500);
  });

  function clear_arr() {
    mach_arr_not_found = [];
  }



});



// ============== ATM_Replenishment Post ============== ATM_Replenishment Post ==============
// ============== ATM_Replenishment Post ============== ATM_Replenishment Post ==============

app.post('/atm_replenishment', (req, res) => {

  console.log("atm_replenishment Post");
  mach_arr_not_found = [];

  if (req.body.mach_num != "" && req.body.mach_num != null) {

    console.log(req.body.mach_num);
    const mach_id_body_many = (req.body.mach_num).split("\n").map(item => item.trim());
    const mach_st_body_many = (req.body.Schedule0).split("\n").map(item => item.trim());
    console.log(mach_id_body_many);
    // const mach_id_body = req.body.mach_num;
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    // console.log(currentDate);
    const mach_arr = [];

    const date_foc = "";
    if (parseInt((req.body.force_date).replace(/-/g, '')) == parseInt(currentDate.substring(0, 10).replace(/-/g, ''))) {

      Event_atm.find({}, (err, allmach) => {

        for (i = 0; i < allmach.length; i++) {
          mach_arr.push(allmach[i].mach_id);
        }

        for (v = 0; v < mach_id_body_many.length; v++) {
          if (mach_arr.includes(mach_id_body_many[v])) {

          } else {
            mach_arr_not_found.push(mach_id_body_many[v]);
          }
        }

        // console.log(mach_arr_not_found);
        // console.log(mach_arr);

        for (t = 0; t < mach_id_body_many.length; t++) {
          const st = mach_st_body_many[t];
          if (mach_arr.includes(mach_id_body_many[t])) {
            Event_atm.find({ mach_id: mach_id_body_many[t] }, (err, mach) => {
              // console.log(mach[0].mach_id);
              let newEvent7 = new Event_atm_rep_log({
                bank: mach[0].bank,
                mach_id: mach[0].mach_id,
                name: mach[0].name,
                zone: mach[0].zone,
                area: mach[0].area,
                open_time: currentDate,
                close_time: null,
                schedule_time: st,
                leader: "",
                ops_emp: req.body.user_name,
                ops_emp2: "",
                service_type: "",
                end: 0,
                status: 0,
                deleted: 0

              });


              newEvent7.save();
            })
          }
        }
        console.log("upload done");
        res.redirect('atm_replenishment');

      })

    } else {

      Event_atm.find({}, (err, allmach) => {

        for (i = 0; i < allmach.length; i++) {
          mach_arr.push(allmach[i].mach_id);
        }

        for (v = 0; v < mach_id_body_many.length; v++) {
          if (mach_arr.includes(mach_id_body_many[v])) {

          } else {
            mach_arr_not_found.push(mach_id_body_many[v]);
          }
        }

        // console.log(mach_arr_not_found);
        // console.log(mach_arr);
        const forcedaytime = new Date((req.body.force_date).substring(0, 10) + "T06:00:00.000+00:00");
        console.log(forcedaytime);


        for (t = 0; t < mach_id_body_many.length; t++) {
          const st = mach_st_body_many[t];
          if (mach_arr.includes(mach_id_body_many[t])) {
            Event_atm.find({ mach_id: mach_id_body_many[t] }, (err, mach) => {
              // console.log(mach[0].mach_id);
              let newEvent7 = new Event_atm_rep_log({
                bank: mach[0].bank,
                mach_id: mach[0].mach_id,
                name: mach[0].name,
                zone: mach[0].zone,
                area: mach[0].area,
                open_time: forcedaytime,
                close_time: null,
                schedule_time: st,
                leader: "",
                ops_emp: req.body.user_name,
                ops_emp2: "",
                service_type: "",
                end: 0,
                status: 0,
                deleted: 0

              });


              newEvent7.save();
            })
          }
        }
        console.log("upload done");
        res.redirect('atm_replenishment');

      })
    };




  }



  if (req.body.up_received == 2) {
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    const id2 = req.body.up_id;
    console.log(id2);
    Event_atm_rep_log.updateOne({ _id: id2 }, { $set: { "close_time": currentDate, "ops_emp2": req.body.user_name2, "end": 1 } })
      .then(result => { res.redirect('atm_replenishment'); });

  }

  const id = req.body._id_up;

  if (id != null && id != "" && req.body.deleted_dock == 0) {

    const shift_one_start = new Date((req.body.time_open_edit).substring(0, 10) + "T06:00:00.000+00:00");
    const shift_two_start = new Date((req.body.time_open_edit).substring(0, 10) + "T16:00:00.000+00:00");
    const shift_two_end = new Date((req.body.time_open_edit).substring(0, 8) + (parseInt((req.body.time_open_edit).substring(8, 10)) + 1) + "T06:00:00.000+00:00");

    // console.log(shift_one_start);
    // console.log(shift_two_start);
    // console.log(shift_two_end);

    Event_atm_rep_log.updateOne({ _id: id }, { $set: { "schedule_time": req.body.Schedule_edit } })
      .then(result => {

        // console.log(req.body.Leader_edit);
        // console.log(req.body.area_name_edit2);

        if (req.body.Leader_edit == null || req.body.Leader_edit == "") {
          res.redirect('atm_replenishment');
        }


        if (req.body.Leader_edit != null && req.body.Leader_edit != "" && (((req.body.time_open_edit).substring(14, 16) >= 4 && (req.body.time_open_edit).substring(24, 26) == "PM") || ((req.body.time_open_edit).substring(14, 16) < 6 && (req.body.time_open_edit).substring(24, 26) == "AM") || ((req.body.time_open_edit).substring(14, 16) == 12 && (req.body.time_open_edit).substring(24, 26) == "AM"))) {

          Event_atm_rep_log.updateMany({ area: req.body.area_name_edit2, end: 0, open_time: { $gte: shift_two_start, $lt: shift_two_end } }, { $set: { "leader": req.body.Leader_edit } }).then(result => { res.redirect('atm_replenishment'); });
          console.log("Shift 1");
        }

        if (req.body.Leader_edit != null && req.body.Leader_edit != "" && (((req.body.time_open_edit).substring(14, 16) >= 6 && (req.body.time_open_edit).substring(24, 26) == "AM") || ((req.body.time_open_edit).substring(14, 16) < 4 && (req.body.time_open_edit).substring(24, 26) == "PM") || ((req.body.time_open_edit).substring(14, 16) == 12 && (req.body.time_open_edit).substring(24, 26) == "PM"))) {

          Event_atm_rep_log.updateMany({ area: req.body.area_name_edit2, end: 0, open_time: { $gte: shift_one_start, $lt: shift_two_start } }, { $set: { "leader": req.body.Leader_edit } }).then(result => { res.redirect('atm_replenishment'); });
          console.log("Shift 2");
        }

      });

  }

  if (id != null && id != "" && req.body.deleted_dock == 1) {
    Event_atm_rep_log.updateOne({ _id: id }, { $set: { "deleted": 1 } })
      .then(result => { res.redirect('atm_replenishment'); });
  }

});



// ============== atm_replenishment_done Get ============== atm_replenishment_done Get ==============
// ============== atm_replenishment_done Get ============== atm_replenishment_done Get ==============

app.get('/atm_replenishment_done', (req, res) => {
  // 

  console.log("ATM Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Event_atm_rep_log.find({}).sort({ area: -1 }).exec(function (err, mach_rep) {
        // console.log(data_List);
        // console.log(product_data);
        res.render('events/atm_replenishment_done', {
          machs_rep: mach_rep,
          user_data: check_session[0],
          machs_arr_not_found: mach_arr_not_found
        });
      })

    } else {
      res.redirect('/login');
    }
    setInterval(clear_arr, 500);
  });

  function clear_arr() {
    mach_arr_not_found = [];
  }



});



// ============== atm_replenishment_done Post ============== atm_replenishment_done Post ==============
// ============== atm_replenishment_done Post ============== atm_replenishment_done Post ==============

app.post('/atm_replenishment_done', (req, res) => {

  console.log("atm_replenishment_done Post");
  mach_arr_not_found = [];
  if (req.body.mach_num != "" && req.body.mach_num != null) {

    console.log(req.body.mach_num);
    const mach_id_body_many = (req.body.mach_num).split("\n").map(item => item.trim());
    const mach_st_body_many = (req.body.Schedule0).split("\n").map(item => item.trim());
    console.log(mach_id_body_many);
    // const mach_id_body = req.body.mach_num;
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    // console.log(currentDate);
    const mach_arr = [];


    Event_atm.find({}, (err, allmach) => {

      for (i = 0; i < allmach.length; i++) {
        mach_arr.push(allmach[i].mach_id);
      }

      for (v = 0; v < mach_id_body_many.length; v++) {
        if (mach_arr.includes(mach_id_body_many[v])) {

        } else {
          mach_arr_not_found.push(mach_id_body_many[v]);
        }
      }

      // console.log(mach_arr_not_found);
      // console.log(mach_arr);

      for (t = 0; t < mach_id_body_many.length; t++) {
        const st = mach_st_body_many[t];
        if (mach_arr.includes(mach_id_body_many[t])) {
          Event_atm.find({ mach_id: mach_id_body_many[t] }, (err, mach) => {
            // console.log(mach[0].mach_id);
            let newEvent7 = new Event_atm_rep_log({
              bank: mach[0].bank,
              mach_id: mach[0].mach_id,
              name: mach[0].name,
              zone: mach[0].zone,
              area: mach[0].area,
              open_time: currentDate,
              close_time: null,
              schedule_time: st,
              leader: "",
              ops_emp: req.body.user_name,
              service_type: "",
              end: 0,
              status: 0,
              deleted: 0

            });


            newEvent7.save();
          })
        }
      }
      console.log("upload done");
      res.redirect('atm_replenishment_done');

    })
  }



  if (req.body.up_received == 2) {
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    const id2 = req.body.up_id;
    console.log(id2);
    Event_atm_rep_log.updateOne({ _id: id2 }, { $set: { "close_time": currentDate, "end": 1 } })
      .then(result => { res.redirect('atm_replenishment_done'); });

  }
});



// ============== atm_maintenance Get ============== atm_maintenance Get ==============
// ============== atm_maintenance Get ============== atm_maintenance Get ==============

app.get('/atm_maintenance', (req, res) => {
  // 

  console.log("ATM Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Event_atm_maint_log.find({}).sort({ area: -1 }).exec(function (err, mach_maint) {
        // console.log(data_List);
        // console.log(product_data);
        res.render('events/atm_maintenance', {
          machs_maint: mach_maint,
          user_data: check_session[0],
          mach_arr_not_found: mach_arr_not_found
        });
      })

    } else {
      res.redirect('/login');
    }
    setInterval(clear_arr, 500);
  });

  function clear_arr() {
    mach_arr_not_found = [];
  }






});



// ============== atm_maintenance Post ============== atm_maintenance Post ==============
// ============== atm_maintenance Post ============== atm_maintenance Post ==============

app.post('/atm_maintenance', (req, res) => {
  console.log("atm_maintenance");
  maint_arr_not_found = [];
  if (req.body.maint_num0 != "" && req.body.maint_num0 != null) {

    console.log(req.body.maint_num0);
    const maint_id_body_many = req.body.maint_num0 ? req.body.maint_num0.split("\n").map(item => item.trim()) : [];
    const maint_st_body_many = req.body.Service0 ? req.body.Service0.split("\n").map(item => item.trim()) : [];
    const maint_rf_body_many = req.body.Reference0 ? req.body.Reference0.split("\n").map(item => item.trim()) : [];
    // const maint_date_body_many = req.body.date0? req.body.date0.split("\n").map(item => item.trim()): [];
    // const maint_st_body_many = (req.body.Schedule00).split("\n").map(item => item.trim());
    console.log(maint_id_body_many);
    const mach_id_body = req.body.mach_num;
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    // console.log(currentDate);
    const mach_arr = [];


    Event_atm.find({}, (err, allmach) => {

      for (i = 0; i < allmach.length; i++) {
        mach_arr.push(allmach[i].mach_id);
      }

      for (v = 0; v < maint_id_body_many.length; v++) {
        if (mach_arr.includes(maint_id_body_many[v])) {

        } else {
          maint_arr_not_found.push(maint_id_body_many[v]);
        }
      }

      // console.log(maint_arr_not_found);
      // console.log(mach_arr);

      for (t = 0; t < maint_id_body_many.length; t++) {
        const st = maint_st_body_many[t];
        const rf = maint_rf_body_many[t];
        // const date = maint_date_body_many ;

        if (mach_arr.includes(maint_id_body_many[t])) {
          Event_atm.find({ mach_id: maint_id_body_many[t] }, (err, mach) => {
            // console.log(mach[0].mach_id);
            let newEvent8 = new Event_atm_maint_log({
              bank: mach[0].bank,
              mach_id: mach[0].mach_id,
              name: mach[0].name,
              zone: mach[0].zone,
              area: mach[0].area,
              open_time: currentDate,
              close_time: null,
              leader: "",
              ops_emp: req.body.user_name,
              service_type: st,
              notes: "",
              reference_number: rf,
              end: 0,
              status: 0,
              deleted: 0

            });


            newEvent8.save();
          })
        }
      }
      console.log("upload done");
      res.redirect('atm_maintenance');

    })
  }



  if (req.body.up_received == 2) {
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    const id2 = req.body.up_id;
    console.log(id2);
    Event_atm_maint_log.updateOne({ _id: id2 }, { $set: { "close_time": currentDate, "end": 1 } })
      .then(result => { res.redirect('atm_maintenance'); });

  }
});


var mach_arr_not_found = [];
// ============== atm_maintenance_done Get ============== atm_maintenance_done Get ==============
// ============== atm_maintenance_done Get ============== atm_maintenance_done Get ==============

app.get('/atm_maintenance_done', (req, res) => {
  // 

  console.log("ATM Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Event_atm_maint_log.find({}).sort({ area: -1 }).exec(function (err, mach_maint) {
        // console.log(data_List);
        // console.log(product_data);
        res.render('events/atm_maintenance_done', {
          machs_maint: mach_maint,
          user_data: check_session[0],
          mach_arr_not_found: mach_arr_not_found
        });
      })

    } else {
      res.redirect('/login');
    }
    setInterval(clear_arr, 500);
  });

  function clear_arr() {
    mach_arr_not_found = [];
  }


});



// ============== atm_maintenance_done Post ============== atm_maintenance_done Post ==============
// ============== atm_maintenance_done Post ============== atm_maintenance_done Post ==============

app.post('/atm_maintenance_done', (req, res) => {
  console.log("atm_maintenance_done");
  maint_arr_not_found = [];
  if (req.body.maint_num0 != "" && req.body.maint_num0 != null) {

    console.log(req.body.maint_num0);
    const maint_id_body_many = req.body.maint_num0 ? req.body.maint_num0.split("\n").map(item => item.trim()) : [];
    const maint_st_body_many = req.body.Service0 ? req.body.Service0.split("\n").map(item => item.trim()) : [];
    const maint_rf_body_many = req.body.Reference0 ? req.body.Reference0.split("\n").map(item => item.trim()) : [];
    // const maint_date_body_many = req.body.date0? req.body.date0.split("\n").map(item => item.trim()): [];
    // const maint_st_body_many = (req.body.Schedule00).split("\n").map(item => item.trim());
    console.log(maint_id_body_many);
    const mach_id_body = req.body.mach_num;
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    // console.log(currentDate);
    const mach_arr = [];


    Event_atm.find({}, (err, allmach) => {

      for (i = 0; i < allmach.length; i++) {
        mach_arr.push(allmach[i].mach_id);
      }

      for (v = 0; v < maint_id_body_many.length; v++) {
        if (mach_arr.includes(maint_id_body_many[v])) {

        } else {
          maint_arr_not_found.push(maint_id_body_many[v]);
        }
      }

      // console.log(maint_arr_not_found);
      // console.log(mach_arr);

      for (t = 0; t < maint_id_body_many.length; t++) {
        const st = maint_st_body_many[t];
        const rf = maint_rf_body_many[t];
        // const date = maint_date_body_many ;

        if (mach_arr.includes(maint_id_body_many[t])) {
          Event_atm.find({ mach_id: maint_id_body_many[t] }, (err, mach) => {
            // console.log(mach[0].mach_id);
            let newEvent8 = new Event_atm_maint_log({
              bank: mach[0].bank,
              mach_id: mach[0].mach_id,
              name: mach[0].name,
              zone: mach[0].zone,
              area: mach[0].area,
              open_time: currentDate,
              close_time: null,
              leader: "",
              ops_emp: req.body.user_name,
              service_type: st,
              notes: "",
              reference_number: rf,
              end: 0,
              status: 0,
              deleted: 0

            });


            newEvent8.save();
          })
        }
      }
      console.log("upload done");
      res.redirect('atm_maintenance_done');

    })
  }



  if (req.body.up_received == 2) {
    const datetime = new Date();
    const currentDate = datetime.getFullYear() + "-"
      + (datetime.getMonth() + 1).toString().padStart(2, '0') + "-"
      + datetime.getDate().toString().padStart(2, '0') + "T"
      + (datetime.getHours() + 1).toString().padStart(2, '0') + ":"
      + datetime.getMinutes().toString().padStart(2, '0') + ":"
      + datetime.getSeconds().toString().padStart(2, '0') + ".000+00:00";
    const id2 = req.body.up_id;
    console.log(id2);
    Event_atm_maint_log.updateOne({ _id: id2 }, { $set: { "close_time": currentDate, "end": 1 } })
      .then(result => { res.redirect('atm_maintenance_done'); });

  }
});


// ============== requirement Get ============== requirement Get ==============
// ============== requirement Get ============== requirement Get ==============

app.get('/requirement', (req, res) => {
  console.log("Requirement Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {

      Emp.find({ comp_branch: { $in: ["العمليات"] }, work_status: 0, deleted: 0 }).exec((err, emp) => {
        // console.log(emp);
        res.render('events/requirement', {
          emps: emp,
          user_data: check_session[0]
        });
      });


    }
  });
});

// ============== requirement Post ============== requirement Post ==============
// ============== requirement Post ============== requirement Post ==============

app.post('/requirement', (req, res) => {

  console.log("Requirement Post");
  const tableData = JSON.parse(req.body.tableData);
  console.log(tableData);

  console.log(tableData[0][0]);

  const updatePromises = tableData.map((row) =>
    Emp.updateOne(
      { employee_id: row[0] },
      { $set: { "selah": row[1], "tawqe3": row[2], "mozawla": row[3], "mozawla_mo": row[4], "ops_emp": row[5], "new": row[6], "mohema": row[7], "priority": row[8], "leader": row[9] } }
    )
  );

  Promise.all(updatePromises)
    .then(() => {
      res.redirect('requirement');
    })
    .catch((error) => {
      console.error(error);
      res.status(500).send("An error occurred while updating the data.");
    });
});



// ============== tash4ela_mohasana Post ============== tash4ela_mohasana Post ==============
// ============== tash4ela_mohasana Post ============== tash4ela_mohasana Post ==============

app.get('/tash4ela_mohasana', (req, res) => {

  console.log("tash4ela_mohasana Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1 && (check_session[0].privilege == "creator" || check_session[0].privilege == "admin" || check_session[0].privilege == "atm-admin" || check_session[0].privilege == "atm-user")) {


      const { mohDate00: startDateString, mohDate1000: endDateString } = req.query;


      let startDate, endDate;
      // console.log("the date "+startDate );
      // console.log("the date "+endDate );


      try {
        if (startDateString && endDateString) {
          // Both dates provided
          startDate = new Date(`${startDateString}T00:00:00Z`);
          endDate = new Date(`${endDateString}T23:59:59Z`);
          console.log("Using both start and end dates");
        } else if (startDateString) {
          // Only start date provided
          startDate = new Date(`${startDateString}T00:00:00Z`);
          endDate = new Date(`${startDateString}T23:59:59Z`);
          console.log("Using start date only");
        } else if (endDateString) {
          // Only end date provided
          startDate = new Date(`${endDateString}T00:00:00Z`);
          endDate = new Date(`${endDateString}T23:59:59Z`);
          console.log("Using end date only");
        } else {
          // No dates provided, use today's date
          const today = new Date();
          const todayString = today.toISOString().split('T')[0];
          startDate = new Date(`${todayString}T00:00:00Z`);
          endDate = new Date(`${todayString}T23:59:59Z`);
          console.log("Using today's date");
        }

        // Validate dates
        if (isNaN(startDate) || isNaN(endDate)) {
          return res.status(400).send('Invalid date format provided.');
        }




        var today = new Date();





        Event.find({ moh_date: { $gte: startDate, $lte: endDate }, type: "تسليم محصنة", received: "0", deleted: 0 }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
          DataLists.find({}).exec(function (err, data_List) {


            // console.log("the data"+ transaction_data  );

            res.render('events/tash4ela_mohasana', {
              transactions_data: transaction_data,
              data_Lists: data_List,
              user_data: check_session[0],
              ser_date1: startDateString || '',
              ser_date2: endDateString || '',

            });

          });
        });



      } catch (error) {
        console.error('Error processing dates:', error);
        return res.status(500).send('Server Error');
      }
    } else {
      res.redirect('/login');
    }

  });




});