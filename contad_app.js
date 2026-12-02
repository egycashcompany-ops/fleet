const express = require('express');
const session = require('express-session');
const multer = require("multer");
const https = require('https');
const fs = require('fs');
const moment = require('moment-timezone');
const bodyParser = require('body-parser');
const db = require('./config/database');

const Event_transactions = require('./models/transactions.js');
const DataLists = require('./models/data_lists.js');
const Event_fleet = require('./models/fleet.js');
const Event_it_products = require('./models/it_products.js');
const Event_it_receipts = require('./models/it_receipts.js');
const Event_atm = require('./models/atm.js');
const Event_atm_rep_log = require('./models/atm_rep_log.js');
const Event_atm_maint_log = require('./models/atm_maint_log.js');
const Emp = require('./models/emp.js');
const EventCarsLog = require('./models/cars_log.js');
const Event_governorates = require('./models/governorates.js');
const Event_cites = require('./models/cites.js');
const EventUserStatus = require('./models/user_status.js');
const EventUserLogin = require('./models/user_login.js');
const EventBanks = require('./models/banks_contract.js');
const EventBank_Branches = require('./models/bank_branches.js');
const EventCarsMaintenance = require('./models/cars_maintenance.js');
const AbsenceEvent = require('./models/absence.js');
const CarLock = require('./models/car_lock.js');
const EventFilter = require('./models/fleet_filter.js');
const EventTash = require('./models/tash4ela.js');
const Eventaccident = require('./models/fleet_accident.js');

const Event12 = require('./models/filters.js');
const Event8 = require('./models/atm_maint_log.js');
const Event14 = require('./models/atm_mailss.js');
const Event15 = require('./models/emp.js');
const Event6 = require('./models/atm.js');
const CarViolationsModel = require('./models/car_violations.js');

const ejs = require('ejs');
const { Int32 } = require('mongodb');
const { result, isEmpty } = require('lodash');
// const { contains, Event_transactions, data } = require('jquery');
const os = require('os');

const app = express();

app.set('view engine', 'ejs');

// Session Configuration
app.use(session({
  secret: process.env.SESSION_SECRET || require('crypto').randomBytes(32).toString('hex'), // set SESSION_SECRET on the server; never in git
  resave: false,
  saveUninitialized: true,
  cookie: { secure: false } // Set to true if using HTTPS
}));

// // Server Run
// app.listen(6060, function () {
//   console.log('server is running');
// });

// Load SSL certificates
const sslOptions = {
  key: fs.readFileSync(process.env.TLS_KEY_PATH || 'key.pem'), // the key file lives on the server only; never in git
  cert: fs.readFileSync(process.env.TLS_CERT_PATH || 'cert.pem')
};

// Start HTTPS server
https.createServer(sslOptions, app).listen(6060, () => {
  console.log('✅ HTTPS server running at https://localhost:6060');
});

app.use(express.static(__dirname + '/views'));
app.use(express.static('public'));
app.use(express.static('files'));
app.use(express.static('routes'));
app.use(express.static('node_modules'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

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

//// ============ Routes ============
//// ============ Routes ============
//// ============ Routes ============

app.get('/home', checkAuthenticated, (req, res) => {
  console.log("Home Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: user.username }, (err, check_session) => {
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
  EventUserStatus.updateOne({ status: 1, user: user.username }, { $set: { "status": 0, "logout_time": Date.now() } })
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

  // Check if this is a logout request
  if (req.body.logout_input) {
    const username = req.body.logout_input;

    EventUserStatus.updateOne({ status: 1, user: username }, { $set: { status: 0, logout_time: Date.now() } })
      .then(() => {
        req.session.destroy(err => {
          if (err) {
            console.error(err);
            return res.redirect('/home');
          }
          res.clearCookie('connect.sid');
          res.redirect('/home');
        });
      })
      .catch(err => {
        console.error(err);
        res.redirect('/home');
      });
    return;
  }

  const usernameUp = req.body.username_up;
  const passwordUp = req.body.Password_up;

  if (!usernameUp || !passwordUp) {
    return res.render('events/login', { pass: 2, username: null });
  }

  EventUserLogin.find({ user_name: usernameUp }, (err, session) => {
    if (err) {
      console.error(err);
      return res.render('events/login', { pass: 2, username: null });
    }

    if (session.length === 1) {
      if (session[0].password === passwordUp) {
        EventUserStatus.find({ user: usernameUp, status: 1 }, (err, checkSession) => {
          if (err) {
            console.error(err);
            return res.render('events/login', { pass: 2, username: null });
          }

          if (checkSession.length === 0) {
            req.session.user = {
              username: usernameUp,
              privilege: session[0].privilege
            };

            let newEventUserStatus = new EventUserStatus({
              user: usernameUp,
              status: 1,
              login_time: Date.now(),
              logout_time: null,
              computer_name: os.hostname(),
              homedir: os.userInfo().homedir,
              type: os.type(),
              privilege: session[0].privilege
            });

            newEventUserStatus.save()
              .then(() => res.redirect('/home'))
              .catch(err => {
                console.error(err);
                res.render('events/login', { pass: 2, username: null });
              });
          } else {
            res.render('events/login', { pass: 3, username: usernameUp });
          }
        });
      } else {
        res.render('events/login', { pass: 0, username: null });
      }
    } else {
      res.render('events/login', { pass: 2, username: null });
    }
  });
});



// ============== main_ops Get ============== main_ops Get ==============
// ============== main_ops Get ============== main_ops Get ==============
// Other routes remain the same
// Add the rest of your routes here...

app.get('/main_ops', checkAuthenticated, (req, res) => {
  console.log("main_ops Get");

  // const user = req.session.user;

  // EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    // if (check_session.length == 1) {
      const today = new Date();
      const formattedToday = new Date(today.toLocaleDateString('sv-SE'));
      Event_transactions.find({
        $or: [
          { rec_date: formattedToday, type: "يومي" },
          { del_date: formattedToday, type: "محصنة", status: [1, 3] }
        ],
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
            EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
              EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code: 1, "area": 1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
                Emp.find({ work_status: 1, deleted: 0, $and: [{ employee_title: { $not: /الى/ } }, { leader : 1 }], department: 'نقل الاموال', sub_department: "التشغيل" }).sort({ employee_id: 1 }).exec(function (err, emps) {
                  const bankNames = bank.map(bank => bank.bank_name_ops);
                  const areas = [...new Set(branche.map(b => b.area))];
                  // console.log(branche);
                  console.log(req.body);

                  // console.log(formattedToday);
                  res.render('events/main_ops', {
                    banks: bankNames,
                    branches: branche,
                    area: areas,
                    cars: car,
                    empp: emps,
                    transactions_data: transaction_data,
                    data_Lists: data_List,
                    user_data: {user:"pola"}
                  });
                });
              });
            });
          });
        });
      });
    // } else {
    //   res.redirect('/login');
    // }
  });
// });


// ============== main_ops post ============== main_ops post ==============
// ============== main_ops post ============== main_ops post ==============

app.post('/main_ops', (req, res) => {

  console.log("main_ops Post");
  // console.log(req.body);
  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  if (req.body.mainBank != null && req.body.fromBranch != null && req.body.toBranch != null && req.body.currency1 != null && req.body.contractValue != null && req.body.teamLeader != null && req.body.shipmentDate != null && req.body.multi_currency != "on") {
    let newEvent = new Event_transactions({

      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: false,
      denominations:[]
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
    let newEvent = new Event_transactions({
      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: false,
      denominations:[]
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

    // console.log(req.body);
    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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

    // console.log(req.body);


    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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
    Event_transactions.updateOne({ _id: id }, { $set: { "deleted": 1, "deleted_user": req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('main_ops'); });

  }

  console.log(req.body.shipment__type);
  if (req.body.up_received == 1 && req.body.shipment__type == "يومي") {
    console.log("received_date يومي");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 0, "received_user": "", "received_date": null, "status": 0 } })
      .then(result => { res.redirect('main_ops'); });
  } else if (req.body.up_received == 1 && req.body.shipment__type == "محصنة") {
    console.log("received_date محصنة");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 0, "received_user": "", "received_date": null, "status": 3 } })
      .then(result => { res.redirect('main_ops'); });

  } else if (req.body.up_received == 0) {
    console.log("user_name_rec");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 1, "received_user": req.body.user_name_rec, "received_date": Date.now(), "status": 1 } })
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


      Event_transactions.aggregate([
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
      Event_transactions.find({

        type: "محصنة",
        status: { $ne: 1 },
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
            EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
              EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code: 1, area: 1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
                Emp.find({ work_status: 1, deleted: 0, $and: [{ employee_title: { $not: /الى/ } }, { leader : 1 }], department: 'نقل الاموال', sub_department: "التشغيل" }).sort({ employee_id: 1 }).exec(function (err, emps) {
                  const bankNames = bank.map(bank => bank.bank_name_ops);
                  const areas = [...new Set(branche.map(b => b.area))];
                  // console.log(branche);
                  // console.log(bankNames);

                  // console.log(formattedToday);
                  res.render('events/mohsana', {
                    banks: bankNames,
                    branches: branche,
                    area: areas,
                    empp: emps,
                    cars: car,
                    transactions_data: transaction_data,
                    data_Lists: data_List,
                    user_data: check_session[0]
                  });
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
    let newEvent = new Event_transactions({

      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: !!req.body.serial_check,
      denominations:[]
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
    let newEvent = new Event_transactions({
      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: !!req.body.serial_check,
      denominations:[]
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
    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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


    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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
    Event_transactions.updateOne({ _id: id }, { $set: { "deleted": 1, "deleted_user": req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('mohsana'); });

  }

  if (req.body.up_received == 1) {
    // console.log("111111111111");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 0 } })
      .then(result => { res.redirect('mohsana'); });

  } else if (req.body.up_received == 0) {
    // console.log("111111111111");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 1 } })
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
      Event_transactions.find({

        type: "محصنة",
        status: { $nin: [1, 2, 3] },
        deleted: 0
      }).sort({ input_date: -1 }).exec(function (err, transaction_data) {
        DataLists.find({}).exec(function (err, data_List) {
          Event_fleet.find({}).sort({ car_code: 1 }).exec(function (err, car) {
            EventBanks.find({ deleted: 0 }, { bank_name_ops: 1, _id: 0 }).sort({ bank_code: 1 }).exec(function (err, bank) {
              EventBank_Branches.find({ deleted: 0 }, { bank_ops: 1, branche_name: 1, branche_code: 1, area: 1, _id: 0 }).sort({ branche_code: 1 }).exec(function (err, branche) {
                Emp.find({ work_status: 1, deleted: 0, employee_title: "قائد طاقم", department: 'نقل الاموال', sub_department: "التشغيل" }).sort({ employee_id: 1 }).exec(function (err, emps) {
                  const bankNames = bank.map(bank => bank.bank_name_ops);
                  const areas = [...new Set(branche.map(b => b.area))];
                  // console.log(branche);
                  // console.log(bankNames);

                  // console.log(formattedToday);
                  res.render('events/receive_mohsana', {
                    banks: bankNames,
                    branches: branche,
                    area: areas,
                    empp: emps,
                    cars: car,
                    transactions_data: transaction_data,
                    data_Lists: data_List,
                    user_data: check_session[0]
                  });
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
    let newEvent = new Event_transactions({

      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      vault_receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: !!req.body.serial_check,
      denominations:[]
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
    let newEvent = new Event_transactions({
      main_bank: req.body.mainBank,
      sec_bank: req.body.toBankSelect,
      receipt_num: "",
      rec_date: req.body.shipmentDate,
      from_code: req.body.fromBranchCode,
      from_name: req.body.fromBranch,
      to_code: req.body.toBranchCode,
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
      leader1_code: req.body.teamLeader_id,
      spe1_1_code: "",
      spe1_2_code: "",
      driver1_code: "",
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
      leader2_code: "",
      spe2_1_code: "",
      spe2_2_code: "",
      driver2_code: "",
      car_num2: "",
      received: 0,
      received_user: "",
      received_date: null,
      deleted: 0,
      deleted_user: "",
      deleted_date: null,
      input_user: req.body.user_name,
      input_user2: "",
      serial: !!req.body.serial_check,
      denominations:[]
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
    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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
        "treasurer_receive": "",
        "treasurer_receive2": req.body.user_name_del,
        "treasurer_receive_date": Date.now(),
        "bag": req.body.bag_count,
        "cartoon": req.body.cartoon_count,
        "box": req.body.box_count,
        "bag_seals": req.body.bag_barcodes,
        "box_seals": req.body.box_barcodes,
        "receipt_num": req.body.receipt_number,
        "status": 2,
        "serial": !!req.body.serial_check_edit,
        "denominations":req.body.denominations_up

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


    Event_transactions.updateOne({ _id: id }, {
      $set: {
        "main_bank": req.body.mainBank_edit00,
        "sec_bank": req.body.toBankEditSelect,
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
        "treasurer_receive": "",
        "treasurer_receive2": req.body.user_name_del,
        "treasurer_receive_date": Date.now(),
        "bag": req.body.bag_count,
        "cartoon": req.body.cartoon_count,
        "box": req.body.box_count,
        "bag_seals": req.body.bag_barcodes,
        "box_seals": req.body.box_barcodes,
        "receipt_num": req.body.receipt_number,
        "status": 2,
        "serial": !!req.body.serial_check_edit,
        "denominations":req.body.denominations_up
      }
    })
      .then(result => { res.redirect('receive_mohsana'); });


  }

  if (req.body.deleted_dock == 1) {
    // console.log(req.body);
    Event_transactions.updateOne({ _id: id }, { $set: { "deleted": 1, "deleted_user": req.body.user_name_del, "deleted_date": Date.now() } })
      .then(result => { res.redirect('receive_mohsana'); });

  }

  if (req.body.up_received == 1) {
    // console.log("111111111111");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 0 } })
      .then(result => { res.redirect('receive_mohsana'); });

  } else if (req.body.up_received == 0) {
    // console.log("111111111111");
    Event_transactions.updateOne({ _id: id2 }, { $set: { "received": 1 } })
      .then(result => { res.redirect('receive_mohsana'); });

  }

});



// ============== vault1_reports Get ============== vault1_reports Get ==============
// ============== vault1_reports Get ============== vault1_reports Get ==============

app.get('/vault1_reports', (req, res) => {
  console.log("vault1_reports Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();

      DataLists.find({}).exec((err, data_List) => {
        res.render('events/vault1_reports', {
          user_data: check_session[0],
        });

      });
    } else {
      res.redirect('/login');
    }
  });
});


//############################## Transction with Tommy #########################################

app.get('/vault1', async (req, res) => {
  const user = req.session.user;
  EventUserStatus.findOne({ status: 1, user: "pola" }, async (err, check_session) => {
    if (err) {
      console.error(err);
      return res.redirect('/error');
    }
    if (check_session && (check_session.privilege === "creator" || check_session.privilege === "IT-admin" || check_session.privilege === "IT-user")) {

      let { start_date } = req.query;
      console.log(start_date);

      var formatted

      let startDate, endDate;
      if (start_date !== undefined) {
        const [year, month, day] = start_date.split("-").map(Number);
        startDate = new Date(year, month - 1, day, 0, 0, 0, 0);
        endDate = new Date(year, month - 1, day, 23, 59, 59, 999);

        // عشان ترجع التاريخ مظبوط للعرض فى الـ EJS
        // res.render("page", { start_date: start_date });
      } else {
        const today = new Date();
        formatted = today.toISOString().split("T")[0];

      }
      console.log(formatted);

      // ###################### dataTransaction1 ######################
      const dataTransaction1 = await Event_transactions.aggregate([
        {
          $match: {
            type: "محصنة",
            status: 2,
            deleted: 0,
            // treasurer_receive_date: { $gte: startDate, $lt: endDate }
          }
        },
        {
          $project: {
            main_bank: 1,
            bag: { $toDouble: { $ifNull: ["$bag", 0] } },
            box: { $toDouble: { $ifNull: ["$box", 0] } },
            cartoon: { $toDouble: { $ifNull: ["$cartoon", 0] } },
            pairs: {
              $map: {
                input: { $range: [0, { $size: { $ifNull: ["$currencies", []] } }] },
                as: "i",
                in: {
                  currency: { $arrayElemAt: ["$currencies", "$$i"] },
                  value: {
                    $convert: {
                      input: { $arrayElemAt: ["$values", "$$i"] },
                      to: "double",
                      onError: 0,
                      onNull: 0
                    }
                  }
                }
              }
            }
          }
        },
        {
          $addFields: {
            egp_doc: {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$pairs",
                      as: "p",
                      cond: { $in: ["$$p.currency", ["EGP", "مصري", "جنيه", "جنيه مصري"]] }
                    }
                  },
                  as: "x",
                  in: "$$x.value"
                }
              }
            },
            other_doc: {
              $sum: {
                $map: {
                  input: {
                    $filter: {
                      input: "$pairs",
                      as: "p",
                      cond: { $not: { $in: ["$$p.currency", ["EGP", "مصري", "جنيه", "جنيه مصري"]] } }
                    }
                  },
                  as: "x",
                  in: "$$x.value"
                }
              }
            }
          }
        },
        {
          $group: {
            _id: "$main_bank",
            count: { $sum: 1 },
            totalEGP: { $sum: "$egp_doc" },
            totalOther: { $sum: "$other_doc" },
            totalBags: { $sum: "$bag" },
            totalBoxes: { $sum: "$box" },
            totalCartoons: { $sum: "$cartoon" }
          }
        },
        // ترتيب البنوك حسب القائمة الجديدة
        {
          $addFields: {
            sortOrder: {
              $switch: {
                branches: [
                  { case: { $eq: ["$_id", "البنك المركزي"] }, then: 1 },
                  { case: { $eq: ["$_id", "مصر"] }, then: 2 },
                  { case: { $eq: ["$_id", "الأهلي"] }, then: 3 },
                  { case: { $eq: ["$_id", "القاهرة"] }, then: 4 },
                  { case: { $eq: ["$_id", "الزراعي"] }, then: 5 },
                  { case: { $eq: ["$_id", "التنمية الصناعية"] }, then: 6 },
                  { case: { $eq: ["$_id", "المصرف المتحد"] }, then: 7 },
                  { case: { $eq: ["$_id", "العقاري المصري العربي"] }, then: 8 },
                  { case: { $eq: ["$_id", "التعمير والإسكان"] }, then: 9 },
                  { case: { $eq: ["$_id", "تنمية الصادرات"] }, then: 10 },
                  { case: { $eq: ["$_id", "التجاري الدولي"] }, then: 11 },
                  { case: { $eq: ["$_id", "نكست"] }, then: 12 },
                  { case: { $eq: ["$_id", "فيصل"] }, then: 13 },
                  { case: { $eq: ["$_id", "أبوظبي الأول"] }, then: 14 },
                  { case: { $eq: ["$_id", "المشرق"] }, then: 15 },
                  { case: { $eq: ["$_id", "قطر الوطني"] }, then: 16 },
                  { case: { $eq: ["$_id", "الشركة المصرفية العربية الدولية"] }, then: 17 },
                  { case: { $eq: ["$_id", "قناة السويس"] }, then: 18 },
                  { case: { $eq: ["$_id", "العربي"] }, then: 19 },
                  { case: { $eq: ["$_id", "المصرف العربي الدولي"] }, then: 20 },
                  { case: { $eq: ["$_id", "المؤسـسة العربية المصرفية"] }, then: 21 },
                  { case: { $eq: ["$_id", "أبوظبي الإسلامي"] }, then: 22 }
                ],
                default: 999
              }
            }
          }
        },
        {
          $sort: { sortOrder: 1 }
        },
        {
          $group: {
            _id: null,
            banks: {
              $push: {
                bank: "$_id",
                count: "$count",
                totalEGP: "$totalEGP",
                totalOther: "$totalOther",
                totalBags: "$totalBags",
                totalBoxes: "$totalBoxes",
                totalCartoons: "$totalCartoons"
              }
            },
            sumCount: { $sum: "$count" },
            sumEGP: { $sum: "$totalEGP" },
            sumOther: { $sum: "$totalOther" },
            sumBags: { $sum: "$totalBags" },
            sumBoxes: { $sum: "$totalBoxes" },
            sumCartoons: { $sum: "$totalCartoons" }
          }
        },
        {
          $project: {
            _id: 0,
            banks: 1,
            totals: {
              count: "$sumCount",
              totalEGP: "$sumEGP",
              totalOther: "$sumOther",
              totalBags: "$sumBags",
              totalBoxes: "$sumBoxes",
              totalCartoons: "$sumCartoons"
            }
          }
        }
      ]);

      // ###################### dataTransaction2 ######################

      const dataTransaction2 = await Event_transactions.aggregate([
        {
          $match: {
            type: "محصنة",
            status: 2,
            deleted: 0,
            // treasurer_receive_date: {
            //   $gte: startDate,
            //   $lt: endDate
            // }
          }
        },

        // نربط currencies مع values
        {
          $project: {
            currencyValuePairs: {
              $zip: { inputs: ["$currencies", "$values"] }
            }
          }
        },

        { $unwind: { path: "$currencyValuePairs", preserveNullAndEmptyArrays: true } },

        {
          $project: {
            currency: { $arrayElemAt: ["$currencyValuePairs", 0] },
            value: {
              $toDouble: { $ifNull: [{ $arrayElemAt: ["$currencyValuePairs", 1] }, 0] }
            }
          }
        },

        // استبعاد المصري
        {
          $match: {
            $or: [
              { currency: { $nin: ["EGP", "مصري", "جنيه", "جنيه مصري"] } },
              { currency: null } // عشان لو مفيش عملات أصلاً
            ]
          }
        },

        // تجميع كل عملة لوحدها
        {
          $group: {
            _id: "$currency",
            total: { $sum: "$value" }
          }
        },

        // إجمالي العملات الأخرى
        {
          $group: {
            _id: null,
            currencies: { $push: { currency: "$_id", total: "$total" } },
            totalOther: { $sum: "$total" }
          }
        },

        // ضمان وجود قيم افتراضية لو مفيش عملات
        {
          $project: {
            _id: 0,
            currencies: {
              $cond: [
                { $eq: ["$currencies", []] },
                [{ currency: null, total: 0 }],
                "$currencies"
              ]
            },
            totalOther: { $ifNull: ["$totalOther", 0] }
          }
        }
      ]);


      res.render('events/vault1', {
        data1: JSON.stringify(dataTransaction1),
        data2: JSON.stringify(dataTransaction2),
        start_date: formatted,
        // end_date: endDate.toISOString().split("T")[0],
        // chartData: JSON.stringify(fullYear),
        // initialYear: new Date().getFullYear(),
        user_data: check_session

      });

    } else {
      res.redirect('/forbidden');
    }
  });
});




// ============== deliver_mohsana Get ============== deliver_mohsana Get ==============
// ============== deliver_mohsana Get ============== deliver_mohsana Get ==============

app.get('/deliver_mohsana', (req, res) => {

  console.log("/deliver_mohsana Get");

  const user = req.session.user;

  // 🗓 تاريخ بكرة
  const tom = new Date();
  tom.setDate(tom.getDate() + 1);
  const tomStr2 = tom.toISOString().slice(0, 10);

  // 👉 لو مفيش باراميتر date_up → نعمل Redirect باللينك الصحيح
  if (!req.query.date_up) {
    return res.redirect(`/deliver_mohsana?date_up=${tomStr2}`);
  }

  const dateUppx = req.query.date_up;
  const dateUppx2 = new Date(dateUppx);
  dateUppx2.setDate(dateUppx2.getDate() + 1);
  const tomdateUppx = dateUppx2.toISOString().slice(0, 10);
  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {


      Emp.find({
        work_status: 1,
        deleted: 0,
        employee_title: { $not: /الى/ },
        department: "نقل الاموال",
        sub_department: "التشغيل",
        comp_branch: "المهندسين"
      }).exec(function (err, emps) {

        EventTash.find({
          tybe: "محصنة",
          car_status:0,
          date: { $gte: dateUppx, $lt: tomdateUppx }
        }).exec((err, mohsanat) => {
          if (err) return console.error(err);

          // console.log(mohsanat);

          // نحول emps ل Map بالـ employee_id -> employee_name
          const empMap = {};
          emps.forEach(emp => {
            // ناخد الاسم الثلاثي فقط
            let nameParts = emp.employee_name.split(" ");
            let thirdName = nameParts.join(" ");
            empMap[emp.employee_id] = thirdName;
          });

          // نبدّل رقم القائد بالاسم
          const result = mohsanat.map(item => {
            return {
              ...item._doc,
              leader: empMap[item.leader] || item.leader // لو مش لاقي الاسم، رجّع الرقم زي ما هو
            };
          });

          // console.log(result);

          Event_transactions.find({

            type: "محصنة",
            status: { $nin: [0, 1, 3] },
            deleted: 0,
            del_date: {
              $gte: dateUppx,
              $lt: tomdateUppx
            }
          }).sort({ input_date: -1 }).exec(function (err, transaction_data) {

            res.render('events//deliver_mohsana', {
              mohsanat: result,
              transaction_data,
              dateUppx,
              user_data: check_session[0]
            });
          });
        });
      });
    }
  });
});



// ============== deliver_mohsana post ============== deliver_mohsana post ==============
// ============== deliver_mohsana post ============== deliver_mohsana post ==============


app.post('/deliver_mohsana/data', async (req, res) => {
  console.log("/deliver_mohsana Post");
  const data = req.body;
  console.log("++++++++++");
  console.log(data);
  console.log("++++++++++");
  try {
    const { car_id, shipment_ids } = req.body;

    if (!car_id || !shipment_ids) {
      return res.status(400).json({ message: 'Missing car_id or shipment_ids' });
    }

    // إنشاء EventTash جديد أو تحديث إذا موجود
    const eventTash = await EventTash.findByIdAndUpdate(
       car_id ,
      { car_status: 1 });

    // تحديث كل شحنة في الـ shipment_ids
    await Promise.all(shipment_ids.map(async (id) => {
      await Event_transactions.findByIdAndUpdate(id, { status: 3 });
    }));
    console.log('تم حفظ البيانات وتحديث الحالات');
    
    // res.status(200).json({ message: 'تم حفظ البيانات وتحديث الحالات' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ في السيرفر' });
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
      DataLists.find({}).exec(function (err, data_List) {
        EventBank_Branches.find({deleted:0}).exec(function (err, branch) {
          Event_cites.find({deleted:0}).exec(function (err, city) {
            Event_governorates.find({}).exec(function (err, governorate) {
              EventBanks.find({deleted:0}).exec(function (err, bank) {
                res.render('events/data_edit', {
                  banks: bank,
                  branches: branch,
                  cities: city,
                  governorates: governorate,
                  data_Lists: data_List,
                  user_data: check_session[0]
                });
              })
            })
          })
        })
      })
    } else {
      res.redirect('/login');
    }
  });
});


// ============== data_edit Post ============== data_edit Post ==============
// ============== data_edit Post ============== data_edit Post ==============
// Add new bank
app.post('/data_edit_add_bank', async (req, res) => {
  console.log("data_edit_add_bank POST");

  const { 
    bank_name, 
    bank_name_arabic, 
    bank_slogan, 
    bank_slogan_arabic, 
    bank_name_ops, 
    user_name 
  } = req.body;

  try {
    // ✅ Check if bank already exists (by English or Arabic name)
    const existingBank = await EventBanks.findOne({
      $or: [
        { bank_name: bank_name },
        { bank_name_arabic: bank_name_arabic }
      ]
    });

    if (existingBank) {
      console.log("Bank already exists:", existingBank.bank_name);
      return res.status(400).send("This bank already exists!");
    }

    // ✅ Count all banks to get new bank_code
    const bankCount = await EventBanks.countDocuments({});

    // ✅ Create new bank document
    const newBank = new EventBanks({
      bank_name,
      bank_name_arabic,
      bank_slogan,
      bank_slogan_arabic,
      bank_code: bankCount + 1,
      status: 1,
      deleted: 0,
      added_by: user_name,
      deleted_by: "",
      added_date: new Date(),
      deleted_date: "",
      bank_name_ops
    });

    // ✅ Save to DB
    await newBank.save();

    console.log("Bank added successfully:", newBank.bank_name);
    res.redirect('/data_edit'); // or send JSON if it's an API
  } catch (error) {
    console.error("Error adding bank:", error);
    res.status(500).send("Server error");
  }
});

//  Check if bank exists (AJAX endpoint)
app.post('/check_bank_exists', async (req, res) => {
  const { bank_name, bank_name_arabic } = req.body;

  try {
    const existingBank = await EventBanks.findOne({
      $or: [
        { bank_name: bank_name },
        { bank_name_arabic: bank_name_arabic }
      ]
    });

    if (existingBank) {
      return res.json({ exists: true });
    } else {
      return res.json({ exists: false });
    }
  } catch (err) {
    console.error("Error checking bank:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Add new branch
app.post('/data_edit_add_branche', async (req, res) => {
  try {
    const {
      bank: bankRaw,
      bank_ops,
      branche_name: brancheRaw,
      branche_code: codeRaw,
      area,
      area2,
      user_name
    } = req.body;

    const bank = (bankRaw || '').trim();
    const branche_name = (brancheRaw || '').trim();
    const branche_code = (codeRaw || '').trim();

    if (!bank || !branche_name) {
      return res.status(400).send('يرجى اختيار البنك وكتابة اسم الفرع.');
    }

    const bankRegex = new RegExp('^' + escapeRegex(bank) + '$', 'i');
    const branchRegex = new RegExp('^' + escapeRegex(branche_name) + '$', 'i');
    const codeRegex = branche_code
      ? new RegExp('^' + escapeRegex(branche_code) + '$', 'i')
      : null;

    // ✅ Check if name or code already exist for that bank
    const existingBranch = await EventBank_Branches.findOne({
      bank: bankRegex,
      $or: [{ branche_name: branchRegex }, { branche_code: codeRegex }]
    });

    if (existingBranch) {
      return res.status(400).send('⚠️ هذا الفرع أو كود الفرع موجود بالفعل لهذا البنك.');
    }

    const newBranch = new EventBank_Branches({
      bank,
      bank_ops: (bank_ops || '').trim(),
      branche_name,
      branche_code,
      area: (area || '').trim(),
      area2: (area2 || area || '').trim(),
      status: 1,
      deleted: 0,
      added_by: user_name || '',
      deleted_by: '',
      added_date: new Date(),
      deleted_date: ''
    });

    await newBranch.save();
    console.log('✅ Branch added successfully:', newBranch.branche_name);

    return res.redirect('/data_edit');
  } catch (err) {
    console.error('data_edit_add_branche error:', err);
    return res.status(500).send('حدث خطأ أثناء إضافة الفرع.');
  }
});

// AJAX check if branch exists
function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Check if branch name or code already exists for the same bank
app.post('/check_branch_exists', async (req, res) => {
  try {
    const bankRaw = (req.body.bank || '').trim();
    const branchRaw = (req.body.branche_name || '').trim();
    const codeRaw = (req.body.branche_code || '').trim();

    if (!bankRaw) {
      return res.status(400).json({ error: 'Bank is required' });
    }

    const bankRegex = new RegExp('^' + escapeRegex(bankRaw) + '$', 'i');
    const query = { bank: bankRegex, deleted: { $ne: 1 } };

    // Check if branch name or code exists for the same bank
    const orConditions = [];
    if (branchRaw) {
      orConditions.push({ branche_name: new RegExp('^' + escapeRegex(branchRaw) + '$', 'i') });
    }
    if (codeRaw) {
      orConditions.push({ branche_code: new RegExp('^' + escapeRegex(codeRaw) + '$', 'i') });
    }

    if (orConditions.length === 0) {
      return res.json({ exists: false });
    }

    const existing = await EventBank_Branches.findOne({
      $and: [query, { $or: orConditions }],
    });

    return res.json({ exists: !!existing });
  } catch (err) {
    console.error('check_branch_exists error:', err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// ✅ Add new currency
app.post('/data_edit_add_currency', async (req, res) => {
  console.log("data_edit_add_currency POST");

  const { currency_new, user_name } = req.body;
  const newCurrency = (currency_new || '').trim();

  if (!newCurrency) {
    return res.status(400).send("Currency name is required.");
  }

  try {
    // Fetch the single data_lists document (assuming only one)
    let dataList = await DataLists.findOne({});

    if (!dataList) {
      dataList = new DataLists({ currencys: [] });
    }

    // Check for duplicates (case insensitive)
    const exists = dataList.currencys?.some(
      c => c.toLowerCase() === newCurrency.toLowerCase()
    );

    if (exists) {
      console.log("Duplicate currency found:", newCurrency);
      return res.status(400).send("⚠️ هذه العملة موجودة بالفعل.");
    }

    // Push the new currency to the array
    dataList.currencys.push(newCurrency);

    // Save changes
    await dataList.save();

    console.log("✅ Currency added:", newCurrency);
    res.redirect('/data_edit');
  } catch (err) {
    console.error("Error adding currency:", err);
    res.status(500).send("خطأ أثناء إضافة العملة الجديدة.");
  }
});

app.post('/check_currency_exists', async (req, res) => {
  try {
    const { currency_new } = req.body;
    const currency = (currency_new || '').trim();

    const dataList = await DataLists.findOne({});
    const exists = dataList?.currencys?.some(
      c => c.toLowerCase() === currency.toLowerCase()
    );

    res.json({ exists });
  } catch (err) {
    console.error("check_currency_exists error:", err);
    res.json({ exists: false });
  }
});

//  Add new city
app.post('/data_edit_add_city', async (req, res) => {
  console.log("data_edit_add_city POST");

  const { user_name, governorate_id, city_name_ar, city_name_en } = req.body;

  try {
    const cityAr = (city_name_ar || '').trim();
    const cityEn = (city_name_en || '').trim();

    if (!governorate_id || !cityAr || !cityEn) {
      return res.status(400).send("⚠️ جميع الحقول مطلوبة.");
    }

    // Check for duplicate by Arabic or English name within same governorate
    const existingCity = await Event_cites.findOne({
      governorate_id: parseInt(governorate_id),
      $or: [
        { city_name_ar: new RegExp(`^${cityAr}$`, 'i') },
        { city_name_en: new RegExp(`^${cityEn}$`, 'i') }
      ]
    });

    if (existingCity) {
      return res.status(400).send("⚠️ هذه المدينة موجودة بالفعل في نفس المحافظة.");
    }

    // Generate new city ID
    const count = await Event_cites.countDocuments({});
    const newId = count + 1;

    const newCity = new Event_cites({
      id: newId,
      governorate_id: parseInt(governorate_id),
      city_name_ar: cityAr,
      city_name_en: cityEn,
      added_by: user_name,
      added_time: new Date(),
      deleted: 0,
      deleted_by: "",
      deleted_time: null,
      edit_by: "",
      edit_time: null
    });

    await newCity.save();
    console.log("✅ City added:", newCity);
    res.redirect('/data_edit');
  } catch (err) {
    console.error("Error adding city:", err);
    res.status(500).send("حدث خطأ أثناء إضافة المدينة.");
  }
});

app.post('/check_city_exists', async (req, res) => {
  try {
    const { governorate_id, city_name_ar, city_name_en } = req.body;

    const cityAr = (city_name_ar || '').trim();
    const cityEn = (city_name_en || '').trim();

    const existingCity = await Event_cites.findOne({
      governorate_id: parseInt(governorate_id),
      $or: [
        { city_name_ar: new RegExp(`^${cityAr}$`, 'i') },
        { city_name_en: new RegExp(`^${cityEn}$`, 'i') }
      ]
    });

    res.json({ exists: !!existingCity });
  } catch (err) {
    console.error("check_city_exists error:", err);
    res.json({ exists: false });
  }
});

//  Delete Bank 
app.post('/data_edit_delete_bank', async (req, res) => {
  try {
    const { delete_Bran, user_name } = req.body;

    if (!delete_Bran || !user_name) {
      console.warn("⚠️ Missing bank name or username.");
      return res.redirect('/data_edit');
    }

    // 🔍 Find existing bank that’s not already deleted
    const bank = await EventBanks.findOne({
      bank_name_arabic: delete_Bran,
      deleted: { $ne: 1 }
    });

    if (!bank) {
      console.warn(`❌ Bank "${delete_Bran}" not found or already deleted.`);
      return res.redirect('/data_edit');
    }

    // 🕒 Use ISO date format (MongoDB default)
    const now = new Date();

    // 🧹 Soft delete the bank
    await EventBanks.updateOne(
      { _id: bank._id },
      {
        $set: {
          deleted: 1,
          deleted_by: user_name,
          deleted_date: now  // ✅ This will be stored as ISO date
        }
      }
    );

    console.log(`✅ Bank "${delete_Bran}" soft-deleted by ${user_name} at ${now.toISOString()}`);

    return res.redirect('/data_edit');
  } catch (err) {
    console.error("❌ Error deleting bank:", err);
    return res.redirect('/data_edit');
  }
});

//  Delete Branch (تأكيد الحذف)
app.post('/data_edit_delete_branch', async (req, res) => {
  try {
    const { delete_Bran, user_name } = req.body;

    if (!delete_Bran || !user_name) {
      console.log("⚠️ Missing branch name or user.");
      return res.redirect('/data_edit');
    }

    // 🔍 Find the branch (not already deleted)
    const branch = await EventBank_Branches.findOne({ branche_name: delete_Bran, deleted: { $ne: 1 } });

    if (!branch) {
      console.log("❌ Branch not found or already deleted:", delete_Bran);
      return res.redirect('/data_edit');
    }

    // 🧹 Soft delete (mark as deleted)
    await EventBank_Branches.updateOne(
      { _id: branch._id },
      {
        $set: {
          deleted: 1,
          deleted_by: user_name,
          deleted_date: new Date().toISOString(),
        },
      }
    );

    console.log(`✅ Branch "${delete_Bran}" deleted by ${user_name}`);
    return res.redirect('/data_edit');
  } catch (err) {
    console.error("❌ Error deleting branch:", err);
    return res.redirect('/data_edit');
  }
});

//  City Soft Delete Route
app.post('/data_edit_delete_city', async (req, res) => {
  try {
    const { delete_city, user_name } = req.body;

    if (!delete_city || !user_name) {
      console.log("⚠️ Missing city name or user_name in POST body.");
      return res.redirect('/data_edit');
    }

    // 🔍 Find city that’s not deleted
    const city = await Event_cites.findOne({ city_name_ar: delete_city, deleted: { $ne: 1 } });

    if (!city) {
      console.log(`❌ City "${delete_city}" not found or already deleted.`);
      return res.redirect('/data_edit');
    }

    // 🧹 Soft delete (update)
    await Event_cites.updateOne(
      { _id: city._id },
      {
        $set: {
          deleted: 1,
          deleted_by: user_name,
          deleted_time: new Date() // ISO UTC time format
        }
      }
    );

    console.log(`✅ City "${delete_city}" deleted by ${user_name}`);
    res.redirect('/data_edit'); // Return silently to the edit page
  } catch (err) {
    console.error("❌ Error deleting city:", err);
    res.redirect('/data_edit');
  }
});


// ============== tashghela Get ============== tashghela Get ==============
// ============== tashghela Get ============== tashghela Get ==============

// ✅ Route tashghela كامل بعد التعديل
app.get('/tashghela', (req, res) => {
  console.log("tashghela Get");

  const user = req.session.user;

  // 🗓️ تاريخ بكرة
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr2 = tomorrow.toISOString().slice(0, 10);

  // 👉 لو مفيش باراميتر date_up → نعمل Redirect باللينك الصحيح
  if (!req.query.date_up) {
    return res.redirect(`/tashghela?date_up=${tomorrowStr2}`);
  }

  const dateUpp2 = req.query.date_up;
  // console.log(tomorrowStr2);
  // console.log(dateUpp2);

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      CarLock.find({ date: dateUpp2, status: { $nin: ["", "ضم ATM"] } })
        .sort({ car_code: 1 })
        .exec(async function (err, cars) {
          const cars_maint = await EventCarsMaintenance.find(
            { deleted: 0, out_date: null },
            { _id: 0, car_code: 1 }
          );
          const codes = cars_maint.map(car => car.car_code);

          // 🗓️ بداية ونهاية اليوم
          const startOfDay = new Date(dateUpp2);
          startOfDay.setHours(0, 0, 0, 0);

          const endOfDay = new Date(dateUpp2);
          endOfDay.setHours(23, 59, 59, 999);

          // 🔹 هات التشغيل المخزن في EventTash لليوم ده
          const tash = await EventTash.find({
            date: { $gte: startOfDay, $lte: endOfDay }
          });

          const tashMap = {};
          tash.forEach(t => {
            tashMap[t.car_num] = t;
          });


          // 🆕 دمج البيانات
          const result = cars.map(car => {
            let carType = car.status;

            // ✅ لو النوع "بدون سائق" → يتعامل كصيانة
            if (carType?.trim() === "بدون سائق") {
              carType = "صيانة";
            }

            // ✅ جِب بيانات التشغيل لو موجودة
            const t = tashMap[car.car_code] || {};



            // console.log(t);
            return {
              car_code: car.car_code,
              type: t.tybe && t.tybe.trim() !== "" ? t.tybe : carType,  // ✅
              value:
                codes.includes(car.car_code) ||
                  car.status?.trim() === "بدون سائق"
                  ? 1
                  : 0,
              leader: t.leader || "",
              emp1: t.emp1 || "",
              emp2: t.emp2 || "",
              direction: t.direction || "",
              time: t.time || "",
              notes: t.notes || ""
            };



          });

          // 👇 جِب الموظفين لبناء القوائم
          Emp.find({
            work_status: 1,
            deleted: 0,
            employee_title: { $not: /الى/ },
            department: "نقل الاموال",
            sub_department: "التشغيل",
            comp_branch: "المهندسين"
          }).exec(function (err, emps) {
            if (err) return next(err);

            // Helper → يرجع الاسم ثلاثي للعرض فقط
            const getThreePartName = fullName => {
              if (!fullName || typeof fullName !== "string") return "";
              return fullName
                .trim()
                .split(" ")
                .slice(0, 3)
                .join(" ");
            };

            // ✅ التصنيف بالـ employee_id بدل الاسم
            const leaders = emps
              .filter(emp => emp.leader === 1)
              .map(emp => emp.employee_id);

            const specialists = emps
              .filter(emp => emp.employee_title.includes("اخصائى"))
              .map(emp => emp.employee_id);

            const allIds = [...new Set([...leaders, ...specialists])];

            const specialistsOnly = allIds.filter(
              id => specialists.includes(id) && !leaders.includes(id)
            );
            const leadersOnly = allIds.filter(
              id => leaders.includes(id) && !specialists.includes(id)
            );
            const both = allIds.filter(
              id => leaders.includes(id) && specialists.includes(id)
            );

            // Map بالكود → يديك بيانات الموظف كاملة
            const empMap = {};
            emps.forEach(emp => {
              empMap[emp.employee_id] = emp;
            });

            // console.log(result[0]);

            Event_cites.find({ deleted: 0 }, 'city_name_ar', (err, all_cites) => {
              if (err) {
                console.error(err);
                return;
              }

              const cities = all_cites.map(c => c.city_name_ar);

              res.render("events/tashghela", {
                emp_data: emps,
                user_data: check_session[0],
                leadersOnly,
                specialistsOnly,
                both,
                result,
                dateUpp2,
                cities,
                idToEmpMap: empMap, // ✅ نمرره للـ EJS باسم ثابت
                getThreePartName
              });
            });
          });
        });
    } else {
      res.redirect("/login");
    }
  });
});


// ============== tashghela Post ============== tashghela Post ==============
// ============== tashghela Post ============== tashghela Post ==============

app.post("/tashghela", async (req, res) => {
  try {
    // لازم تكون موجودة في الفورم: <input type="hidden" name="date_up" value="<%= dateUpp2 %>">
    const dateStr = req.body.date_up; // "YYYY-MM-DD"
    if (!dateStr) throw new Error("date_up is missing from form!");

    // وحّد التاريخ (زيرو وقت عشان يطابق الـ GET)
    const dateObj = new Date(dateStr).toISOString().slice(0, 10);

    // console.log("Date of Post:|"+ dateObj+"|");

    const rows = JSON.parse(req.body.tableData || "[]");

    for (const row of rows) {
      await EventTash.findOneAndUpdate(
        { car_num: row.car_code, date: dateObj }, // ✅ نفس شكل الـ GET
        {
          $set: {
            leader: row.leader || "",
            emp1: row.spe1 || "",
            emp2: row.spe2 || "",
            direction: row.direction || "",
            time: row.time || "",
            tybe: row.tybe || "نقل أموال (يومي)", // ✅ خزّن النوع الصح
            notes: row.notes || "",
            car_status: 0
          }
        },
        { upsert: true, new: true }
      );
    }

    res.redirect("back");
  } catch (err) {
    console.error(err);
    res.status(500).send("Error: " + err.message);
  }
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
      const today = new Date();


      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec((err, carList) => {
        if (err) return res.status(500).send("Database error");

        // إنشاء Arrays فاضية
        const car_types = [];
        const licensList = [];
        const branches = [];
        const departments = [];

        const clean = str => str?.replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();
        // لف على كل عربية
        carList.forEach(car => {
          const car_type = clean(car.car_type);
          const licens = clean(car.licens);
          const branch = clean(car.branch);
          const department = clean(car.department);

          if (car_type && !car_types.includes(car_type)) car_types.push(car_type);
          if (licens && !licensList.includes(licens)) licensList.push(licens);
          if (branch && !branches.includes(branch)) branches.push(branch);
          if (department && !departments.includes(department)) departments.push(department);
        });

        // const unique = new Set();
        // carList.forEach(car => {
        //   if (car.car_type) unique.add(JSON.stringify(car.car_type.split('')));
        // });
        // console.log(departments);

        // رجّع الصفحة مع كل القيم
        res.render('events/fleet', {
          cars: carList,
          car_types,
          licensList,
          departments,
          branches,
          user_data: check_session[0]
        });
      });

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

  if (req.body.cars_type_up != null && req.body.car_code_up != null && req.body.plate_num_up != null && req.body.chassis_num_up != null && req.body.motor_num_up != null && req.body.joining_date_up != null && req.body.expiry_date_up != null && req.body.tarkhees_up != null && req.body.company_branches != null && req.body.company_branches != null && req.body.department != null) {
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
      department: req.body.department,

      issi: req.body.issi_up,
      sn_motorola: req.body.sn_motorola_up,

      deleted: 0,
      status: 1,
      driver: ""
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
        "branch": req.body.company_branches_edit,
        "department": req.body.department_edit,

        "issi": req.body.issi_edit,
        "sn_motorola": req.body.sn_motorola_edit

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


// ============== drivers Get ============== drivers Get ==============
// ============== drivers Get ============== drivers Get ==============

app.get('/drivers', (req, res) => {
  console.log("drivers Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();


      Emp.find({ employee_title: RegExp("سائق"), work_status: 1 }).sort({ employee_id: 1 }).exec((err, driver) => {

        Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec((err, carList) => {
          if (err) return res.status(500).send("Database error");

          // إنشاء Arrays فاضية
          const car_types = [];
          const licensList = [];
          const branches = [];

          const governorates = [...new Set(driver.map(d => d.governorate).filter(Boolean))];
          const departments = [...new Set(driver.map(d => d.department).filter(Boolean))];
          const specializations = [...new Set(driver.map(d => d.specialization).filter(Boolean))];

          const clean = str => str?.replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();
          // لف على كل عربية
          carList.forEach(car => {
            const car_type = clean(car.car_type);
            const licens = clean(car.licens);
            const branch = clean(car.branch);

            if (car_type && !car_types.includes(car_type)) car_types.push(car_type);
            if (licens && !licensList.includes(licens)) licensList.push(licens);
            if (branch && !branches.includes(branch)) branches.push(branch);
          });

          // const unique = new Set();
          // carList.forEach(car => {
          //   if (car.car_type) unique.add(JSON.stringify(car.car_type.split('')));
          // });
          // console.log([...unique]);

          // رجّع الصفحة مع كل القيم
          res.render('events/drivers', {
            drivers: driver,
            cars: carList,
            car_types,
            licensList,
            branches,
            specializations,
            governorates,
            departments,
            user_data: check_session[0]
          });
        });
      });

    } else {
      res.redirect('/login');
    }
  });
});



// ============== drivers Post ============== drivers Post ==============
// ============== drivers Post ============== drivers Post ==============

app.post('/drivers', async (req, res) => {

  console.log("drivers Post");

  // console.log((req.body.contractValue).replace(/[^0-9\.]/g,''));
  // console.log(req.body.mainBank);

  const {
    _id_up,
    license_up,
    license_date_up,
    phnoe_up,
    specialization_up,
    branch_up,
    deleted_dock
  } = req.body;

  try {

    // تعديل بيانات السجل
    await Emp.findByIdAndUpdate(_id_up, {
      license: license_up,
      license_date: license_date_up,
      phone: phnoe_up,
      specialization: specialization_up,
      comp_branch: branch_up
    });
    console.log(`تم تعديل بيانات السجل ذو الـ ID: ${_id_up}`);

    res.redirect('back'); // أو أي redirect حسب ما يناسبك
  } catch (err) {
    console.error("خطأ أثناء تعديل أو حذف السجل:", err);
    res.status(500).send("حدث خطأ أثناء معالجة الطلب");
  }

});


// ============== employees Get ============== employees Get ==============
// ============== employees Get ============== employees Get ==============

app.get('/employees', checkAuthenticated, (req, res) => {
  console.log("employees Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: user.username }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();


      Emp.find({ work_status: 1 }).sort({ car_code: 1 }).exec((err, employees) => {




        res.render('events/employees', {
          employees,
          user_data: check_session[0]
        });
      });
    } else {
      res.redirect('/login');
    }
  });
});



// ============== employees Post ============== employees Post ==============
// ============== employees Post ============== employees Post ==============

app.post('/employees', (req, res) => {

  console.log("employees Post");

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
      deleted: 0,
      status: 1,
      driver: ""
    });

    newEvent3.save()
      .then((result) => {
        console.log("upload done");
        res.redirect('employees');
      })
      .catch((err) => {
        console.log(err);
      })
  }

});


// ============== add_emp Get ============== add_emp Get ==============
// ============== add_emp Get ============== add_emp Get ==============

app.get('/add_emp', checkAuthenticated, (req, res) => {
  console.log("add_emp Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  DataLists.find({}).exec(function (err, data_Lists) {
    Event_governorates.find({}).sort({ id: 1 }).exec(function (err, governorates) {
      const GovernoratesNames = governorates.map(governorate => governorate.governorate_name_ar);
      EventUserStatus.find({ status: 1, user: user.username }, (err, check_session) => {
        Emp.find({}, { _id: 0, employee_id: 1, na_id: 1 }, (err, emps) => {
          const employeeIds = emps.map(emp => emp.employee_id);
          const employeeNaIds = emps.map(emp => emp.na_id);
          if (check_session.length == 1) {

            res.render('events/add_emp', {
              employeeIds,
              employeeNaIds,
              data_Lists,
              GovernoratesNames,
              user_data: check_session[0]
            });

          } else {
            res.redirect('/login');
          }
        });
      });
    });
  });
});


// ============== add_emp Post ============== add_emp Post ==============
// ============== add_emp Post ============== add_emp Post ==============

app.post('/add_emp', (req, res) => {

  console.log("add_emp Post");

  console.log(req.body);

  let newEmp = new Emp({
    employee_id: req.body.emp_code, // كود الموظف
    employee_name: req.body.name, // الأسم بالعربي
    employee_title: req.body.employee_title, // الوظيفة عربي
    comp_branch: req.body.branch, // الفرع بالعربي
    department: req.body.department, // الإدارة بالعربي
    sub_department: req.body.sub_department,
    work_status: 1,
    deleted: 0,
    leader: req.body.employee_title === 'قائد طاقم' ? 1 : 0,
    mozawla: req.body.mozawla === 'قائد طاقم' ? 1 : 0,
    mozawla_mo: 0,
    new: null,
    ops_emp: 0,
    priority: 0,
    selah: 0,
    tawqe3: 0,
    mohema: 0,
    atm: 0,
    ops: 0,
    license: req.body.weapon_license === 'قائد طاقم' ? 1 : 0,

    area: "", // المنطقة للحركة


    eng_name: req.body.name_eng, // الأسم English
    hiring_date: req.body.hiring_date, // تاريخ التعيين
    eng_comp_branch: "", // الفرع English
    eng_department: "", // الإدارة English
    eng_title: "", // الوظيفة English

    specialization: "", // تخصص نقل أموال أم ATM

    birth_date: req.body.birth_date, // تاريخ الميلاد
    age: req.body.age, // السن
    na_id: req.body.na_id, // الرقم القومى
    na_id_end: req.body.na_id_end, // تاريخ الانتهاء
    license_date: req.body.license_date, // تاريخ انتهاء ترخيص القيادة
    birth_governorate: req.body.birth_governorate, // محافظة الميلاد
    governorate: req.body.governorate2, // محافظة السكن
    address: req.body.address, // العنوان
    phone: req.body.phone, // رقم الهاتف
    phone2: req.body.phone2, // رقم هاتف الطوارئ
    marital_status: req.body.marital_status, // الحالة الاجتماعية
    religion: req.body.religion, // الديانة


    qualification1: req.body.qualification1, // 1المؤهل الدراسي
    authority1: req.body.authority1, // جهة الحصول1
    department1: req.body.department1, // قسم1
    date1: req.body.date1, // تاريخ المؤهل1

    qualification2: req.body.qualification2, // المؤهل الدراسي2
    department2: req.body.department2, // قسم2
    authority2: req.body.authority2, // جهة الحصول2
    date2: req.body.date2, // تاريخ المؤهل2

    conscription_Status: req.body.conscription_Status, // الموقف من التجنيد
    update_date: req.body.update_date, // تاريخ التحديث
    reserve_officer: req.body.reserve_officer, // ظابط احتياط

    ssn: req.body.ssn, // الرقم التاميني
    profession: req.body.profession, // المهنة
    profession_code: req.body.profession_code, // كود المهنة
    total_wage: req.body.total_wage, // الاجر الشامل
    subscription_wage: req.body.subscription_wage, // اجر الاشتراك
    basic_wage: req.body.basic_wage, // الاجر الأساسي
    company_share: req.body.company_share, // حصة الشركة
    employee_share: req.body.employee_share, // حصة العامل
    incentive: req.body.incentive, // الحافز

    weapon_license: req.body.weapon_license, // رخصة السلاح
    expiry_Date: req.body.expiry_Date, // تاريخ انتهاء رخصة السلاح
    rank: req.body.rank, // الرتبة
    // mozawla or mozawla_mo
    retirement_date: req.body.retirement_date, // تاريخ الاحالة للمعاش للظباط

    exclusion_date: null, // تاريخ الإستبعاد
    exclusion_reasom: "", // سبب الإستبعاد
    insurance_status: "", // الحالة التأمينية
    exclusion_note: "", // ملاحظات
    exclusion_user: "", // القائم بالإستبعاد
    exclusion_time: null, // يوم الإستبعاد

    added_by: req.body.user_name,
    added_date: new Date(),
    deleted_by: "",
    deleted_date: null
  });

  console.log(newEmp);

  newEmp.save()
    .then((result) => {
      console.log("upload done");
      res.redirect('add_emp');
    })
    .catch((err) => {
      console.log(err);
    })

});



// ============== remove_emp Get ============== remove_emp Get ==============
// ============== remove_emp Get ============== remove_emp Get ==============

app.get('/remove_emp', checkAuthenticated, (req, res) => {
  console.log("remove_emp Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  Emp.find({ work_status: 2 }).sort({ car_code: 1 }).exec((err, removed_employees) => {
    Emp.find({ work_status: 1 }, { employee_id: 1, employee_name: 1 }).sort({ car_code: 1 }).exec((err, employees) => {
      EventUserStatus.find({ status: 1, user: user.username }, (err, check_session) => {
        if (check_session.length == 1) {
          // console.log(employees);
          res.render('events/remove_emp', {
            employees: JSON.stringify(employees),
            removed_employees,
            user_data: check_session[0]
          });

        } else {
          res.redirect('/login');
        }
      });
    });
  });
});


// ============== remove_emp Post ============== remove_emp Post ==============
// ============== remove_emp Post ============== remove_emp Post ==============

app.post('/remove_emp', (req, res) => {

  console.log("remove_emp Post");

  console.log(req.body);

  Emp.updateOne({ _id: req.body.id_remove }, {
    $set: {
      "work_status": 2,
      "exclusion_user": req.body.user_name,
      "exclusion_time": new Date(),
      "exclusion_reasom": req.body.reason,
      "exclusion_note": req.body.notes,
      "exclusion_date": req.body.exclusion_date
    }
  })
    .then(result => { res.redirect('/remove_emp'); });

});


// ============== hr_data_edit Get ============== hr_data_edit Get ==============
// ============== hr_data_edit Get ============== hr_data_edit Get ==============

app.get('/hr_data_edit', (req, res) => {

  console.log("hr_data_edit Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      DataLists.find({}).exec(function (err, data_Lists) {
        res.render('events/hr_data_edit', {
          data_Lists,
          user_data: check_session[0]
        });
      })
    } else {
      res.redirect('/login');
    }
  });

});


// ============== hr_data_edit Post ============== hr_data_edit Post ==============
// ============== hr_data_edit Post ============== hr_data_edit Post ==============

app.post('/hr_data_edit', (req, res) => {

  console.log("hr_data_edit Post");
  console.log(req.body);

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;


  DataLists.find({}).then(result => {
    result.forEach((arrObj) => {

      if (req.body.checkment1 == 1) {

        if ((arrObj.company_branches).includes(req.body.new_branch)) {
          console.log("الفرع موجود قبل كدا");
        } else {
          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "company_branches": req.body.new_branch } })
            .then(result => { res.redirect('/hr_data_edit'); });
        }
      }

      if (req.body.checkment2 == 1) {

        if ((arrObj.sub_department).includes(req.body.new_sub_department)) {
          console.log("القسم موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "sub_department": req.body.new_sub_department } })
            .then(result => { res.redirect('/hr_data_edit'); });
        }
      }


      if (req.body.checkment3 == 1) {

        if ((arrObj.department).includes(req.body.new_department)) {
          console.log("الإدارة موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "department": req.body.new_department } })
            .then(result => { res.redirect('/hr_data_edit'); });
        }
      }

      if (req.body.checkment4 == 1) {

        if ((arrObj.employee_titles).includes(req.body.new_employee_titles)) {
          console.log("الوظيفة موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "employee_titles": req.body.new_employee_titles } })
            .then(result => { res.redirect('/hr_data_edit'); });
        }
      }

      if (req.body.checkment7 == 1) {

        if ((arrObj.bank_branches).includes(req.body.delete_Bran)) {
          console.log("0101");
          DataLists.updateOne({ _id: arrObj._id.toString() }, { $pull: { "bank_branches": req.body.delete_Bran } })
            .then(result => { res.redirect('/hr_data_edit'); });
        } else {
          console.log("البنك مش موجود");
          // DataLists.updateOne({ _id: arrObj._id.toString() }, {  $push: {"currencys": req.body.currency_new } })
          // .then(result => { res.redirect('/hr_data_edit'); });
          res.redirect('/hr_data_edit');
        }
      }


    })
  })
});

// ============== fleet_dashboard Get ============== fleet_dashboard Get ==============
// ============== fleet_dashboard Get ============== fleet_dashboard Get ==============

app.get('/fleet_dashboard', (req, res) => {
  console.log("fleet_dashboard Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      const today = new Date();

      // ✅ نبدأ بتجميع السيارات حسب نوعها
      Event_fleet.aggregate([
        { $match: { deleted: 0 } },
        { $group: { _id: "$car_type", count: { $sum: 1 } } },
        { $sort: { count: -1 } } // ترتيب تنازلي حسب العدد
      ]).exec((err, carTypeCounts) => {
        console.log(carTypeCounts);

        DataLists.find({}).exec((err, data_List) => {
          res.render('events/fleet_dashboard', {
            data_Lists: data_List,
            user_data: check_session[0],
            car_type_counts: carTypeCounts // ← دي النتيجة الجديدة
          });
        });

      });
    } else {
      res.redirect('/login');
    }
  });
});



// ============== cars_log Get ============== cars_log Get ==============
// ============== cars_log Get ============== cars_log Get ==============

// ============== cars_log Get ==============
// ============== cars_log Get ==============
app.get('/cars_log', (req, res) => {

  console.log("cars_log Get");

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length !== 1) return res.redirect('/login');

    Emp.find({ employee_title: { $regex: "سائق" }, deleted: 0, work_status: 1 }).exec(function (err, driver) {

      const driver_name = [...new Set(driver.map(d => d.employee_name).filter(Boolean))];

      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {

        EventCarsLog.find({ deleted: 0 }).sort({ added_date: -1 }).exec(function (err, car_log) {

          const carTypes = [...new Set(car.map(c => c.car_type))];

          DataLists.find({}).exec(function (err, alarms) {

            const alarmCarTypes = alarms[0].carTypes;
            const red_alarm = alarms[0].red_alarm;
            const yellow_alarm = alarms[0].yellow_alarm;

            EventCarsMaintenance.find({ works: "صيانة", deleted: 0 }).sort({ out_date: -1 })
              .exec(function (err, car_maint) {

                // ========= 1) ترتيب الصيانة مع مراعاة null =========
                car_maint.sort((a, b) => {
                  const dateA = new Date(a.out_date || a.in_date || 0);
                  const dateB = new Date(b.out_date || b.in_date || 0);
                  return dateB - dateA; // عايزين الأحدث يظهر الأول
                });

                // ========= 2) آخر صيانة لكل Car =========
                const latestMaintenance = {};
                car_maint.forEach(m => {
                  if (!latestMaintenance[m.car_code]) {
                    latestMaintenance[m.car_code] = m;
                  }
                });

                // نحدد أحدث Log لكل سيارة
const latestLogs = {};
car_log.forEach(log => {
  if (!latestLogs[log.car_code]) {
    latestLogs[log.car_code] = log._id.toString();
  }
});

                // ========= 3) دمج البيانات داخل mergedCarLog =========
                const mergedCarLog = car_log.map(log => {

  const carInfo = car.find(c => c.car_code === log.car_code);

  let maintInfo = null;
  if (carInfo) {
    maintInfo = alarmCarTypes.find(
      a => a.fm_car_type === carInfo.car_type
    );
  }

  const latest = latestMaintenance[log.car_code] || {};

  return {
    ...log._doc,
    car_type: carInfo ? carInfo.car_type : null,
    fm_car_maint: maintInfo ? maintInfo.fm_car_maint : null,
    red_alarm,
    yellow_alarm,
    last_maintenance_counter: latest.counter || null,
    last_maintenance_date: latest.out_date || latest.in_date || null,

    // ★ NEW FEATURE ★
    last_Log: latestLogs[log.car_code] === log._id.toString() ? 1 : 0
  };
});


                // console.log(mergedCarLog);
                const result = mergedCarLog.find(x => x.car_code === "154");

                console.log(result);

                // ========= Render =========
                res.render('events/cars_log', {
                  driver_name,
                  cars: car,
                  car_logs: mergedCarLog,
                  data_Lists: carTypes,
                  user_data: check_session[0]
                });

              });
          });
        });
      });
    });

  });
});





// ============== cars_log post ============== cars_log post ==============
// ============== cars_log post ============== cars_log post ==============

app.post('/cars_log', async (req, res) => {

  console.log("cars_log Post");

  let newEventCarsLog = new EventCarsLog({

    car_code: req.body.car_code_up,
    driver: req.body.driver_name,
    driver2: req.body.driver_name2,
    date: req.body.date_up,
    out_num: req.body.in_num,
    in_num: "",
    km: "",
    notes: req.body.notes_up,
    counter : req.body.maint_count,
    deleted: 0,
    deleted_by: "",
    deleted_date: null,
    added_by: req.body.user_name,
    added_date: new Date()

  });


  const lastDoc = await EventCarsLog.findOne({ car_code: req.body.car_code_up }).sort({ _id: -1 });

  if (lastDoc) {
    await EventCarsLog.findByIdAndUpdate(lastDoc._id, {
      in_num: req.body.in_num, km: req.body.kelo
    });
  }



  newEventCarsLog.save()
    .then((result) => {
      console.log("upload done");
      res.redirect('/cars_log');
    })
    .catch((err) => {
      console.log(err);
    })


});

// ============== cars_log_edit post ============== cars_log_edit post ==============
// ============== cars_log_edit post ============== cars_log_edit post ==============

app.post('/cars_log_edit', async (req, res) => {
  console.log("cars_log_edit Post");

  const {
    _id_up,
    deleted_dock,
    date_up_edit,
    car_code_up_edit,
    driver_name_edit,
    driver_name2_edit,
    out_num_edit,
    in_num_edit,
    notes_up_edit
  } = req.body;

  try {
    if (deleted_dock == 1) {
      // حذف السجل (soft delete)
      await EventCarsLog.findByIdAndUpdate(_id_up, { deleted: 1, deleted_by: req.body.user_name_up, deleted_date: new Date() });
      console.log(`تم تعيين deleted = 1 للسجل ذو الـ ID: ${_id_up}`);
    } else {
      // تعديل بيانات السجل
      await EventCarsLog.findByIdAndUpdate(_id_up, {
        date: date_up_edit,
        car_code: car_code_up_edit,
        driver: driver_name_edit,
        driver2: driver_name2_edit,
        out_num: Number(out_num_edit),
        in_num: in_num_edit ? Number(in_num_edit) : "",
        km: (in_num_edit && out_num_edit) ? Number(in_num_edit) - Number(out_num_edit) : "",
        notes: notes_up_edit
      });
      console.log(`تم تعديل بيانات السجل ذو الـ ID: ${_id_up}`);
    }

    res.redirect('back'); // أو أي redirect حسب ما يناسبك
  } catch (err) {
    console.error("خطأ أثناء تعديل أو حذف السجل:", err);
    res.status(500).send("حدث خطأ أثناء معالجة الطلب");
  }
});


// ============== cars_maintenance Get ============== cars_maintenance Get ==============
// ============== cars_maintenance Get ============== cars_maintenance Get ==============

app.get('/cars_maintenance', (req, res) => {

  console.log("cars_maintenance Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Emp.find({ employee_title: { $regex: "سائق" }, deleted: 0, work_status: 1 }).sort({ car_code: 1 }).exec(function (err, driver) {
        const driver_name = [...new Set(driver.map(d => d.employee_name).filter(Boolean))];
        Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {
          EventCarsMaintenance.find({ deleted: 0, out_date: null }).sort({ in_date: 1 }).exec(function (err, car_maint) {
            EventCarsMaintenance.find({ deleted: 0, out_date: { $ne: null } }).sort({ in_date: 1 }).exec(function (err, car_maint_done) {
              DataLists.find({}).exec(function (err, data_Lists) {
                const fleet_destinations = data_Lists[0].fleet_destinations;
                const fleet_works = data_Lists[0].fleet_works;
                const fleet_spare_parts = data_Lists[0].fleet_spare_parts;
                // console.log(fleet_destinations);
                // console.log(fleet_works);
                // console.log(fleet_spare_parts);
                res.render('events/cars_maintenance', {
                  fleet_destinations,
                  fleet_works,
                  fleet_spare_parts,
                  driver_name,
                  cars: car,
                  car_maints: car_maint,
                  car_maints_done: car_maint_done,
                  user_data: check_session[0]
                });
              });
            });
          });
        });
      })
    } else {
      res.redirect('/login');
    }
  });
});


// ============== cars_maintenance post ============== cars_maintenance post ==============
// ============== cars_maintenance post ============== cars_maintenance post ==============

app.post('/cars_maintenance', (req, res) => {

  console.log("cars_maintenance Post");

  let parts = req.body.spare_parts_up || [];
  // تأكد أنها array دائمًا
  if (!Array.isArray(parts)) parts = [parts];
  // إزالة الفراغات
  parts = parts.filter(p => p && p.trim() !== "");

  let newEventCarsMaintenance = new EventCarsMaintenance({

    in_date: req.body.maint_date_up,
    out_date: null,
    car_code: req.body.car_code_up,
    driver: req.body.driver_name,
    driver2: "",
    destination: req.body.destination_up,
    works: req.body.works_up,
    spare_parts: parts,
    notes: req.body.notes_up,
    counter: req.body.maint_count,
    added_by: req.body.user_name,
    added_date: new Date(),
    out_by: null,
    deleted: 0,
    deleted_by: null,
    deleted_date: null

  });

  newEventCarsMaintenance.save()
    .then((result) => {
      console.log("upload done");
      res.redirect('/cars_maintenance');
    })
    .catch((err) => {
      console.log(err);
    })


});

// ============== cars_maintenance_edit post ============== cars_maintenance_edit post ==============
// ============== cars_maintenance_edit post ============== cars_maintenance_edit post ==============

app.post('/cars_maintenance_edit', async (req, res) => {
  console.log("cars_maintenance_edit Post");



  const {
    _id_up_edit,
    maint_date_up_edit,
    car_code_up_edit,
    driver_name_edit,
    driver2_name_edit,
    destination_up_edit,
    works_up_edit,
    spare_parts_up_edit,
    notes_up_edit,
    out_date_up_edit,
    deleted_dock,
    maint_count_edit
  } = req.body;

  // console.log(req.body);
  let parts_edit = spare_parts_up_edit || [];
  // تأكد أنها array دائمًا
  if (!Array.isArray(parts_edit)) parts_edit = [parts_edit];
  // إزالة الفراغات
  parts_edit = parts_edit.filter(p => p && p.trim() !== "");

  try {
    if (deleted_dock == 1) {
      // حذف السجل (soft delete)
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, { deleted: 1, deleted_by: req.body.user_name_up, deleted_date: new Date() });
      console.log(`تم تعيين deleted = 1 للسجل ذو الـ ID: ${_id_up_edit}`);
    } else if (deleted_dock == 0) {
      // تعديل بيانات السجل
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, {
        in_date: maint_date_up_edit,
        car_code: car_code_up_edit,
        driver: driver_name_edit,
        destination: destination_up_edit,
        works: works_up_edit,
        spare_parts: parts_edit,
        notes: notes_up_edit,
        counter: maint_count_edit
      });
      console.log(`تم تعديل بيانات السجل ذو الـ ID: ${_id_up_edit}`);
    } else if (deleted_dock == 2) {
      // تسجيل خروج
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, { out_by: req.body.user_name_up, out_date: out_date_up_edit, driver2: driver2_name_edit });
      console.log(`تم خروج السيارة : ${_id_up_edit}`);
    } else if (deleted_dock == 3) {
      // تسجيل خروج
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, {
        in_date: maint_date_up_edit,
        car_code: car_code_up_edit,
        driver: driver_name_edit,
        destination: destination_up_edit,
        works: works_up_edit,
        spare_parts: parts_edit,
        notes: notes_up_edit,
        out_date: out_date_up_edit,
        driver2: driver2_name_edit,
        counter: maint_count_edit
      });
      console.log(`تم تعديل بيانات السجل ذو الـ ID: ${_id_up_edit}`);
    } else if (deleted_dock == 4) {
      // حذف السجل (soft delete)
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, { deleted: 1, deleted_by: req.body.user_name_up, deleted_date: new Date() });
      console.log(`تم تعيين deleted = 1 للسجل ذو الـ ID: ${_id_up_edit}`);
    } else if (deleted_dock == 5) {
      // رجع السجل (soft back)
      await EventCarsMaintenance.findByIdAndUpdate(_id_up_edit, { out_by: null, out_date: null, driver2: "" });
      console.log(`تم عوده السجل: ${_id_up_edit}`);
    } else {
      console.log("لا يوجد فورم !!");
    }

    res.redirect('back'); // أو أي redirect حسب ما يناسبك
  } catch (err) {
    console.error("خطأ أثناء تعديل أو حذف السجل:", err);
    res.status(500).send("حدث خطأ أثناء معالجة الطلب");
  }
});

// ============== one_car:_id Get ============== one_car Get:_id ==============
// ============== one_car:_id Get ============== one_car Get:_id ==============

app.get('/one_car', (req, res) => {

  console.log("one_car Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;
  // console.log(req.query);
  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      Event_fleet.find({ deleted: 0 }).sort({ car_code: 1 }).exec(function (err, car) {
        Event_fleet.find({ deleted: 0, car_code: req.query.car_code_up }).exec(function (err, one_car) {
          EventCarsLog.find({ car_code: req.query.car_code_up, deleted: 0 }).sort({ added_date: 1 }).exec(function (err, cars_log) {
            EventCarsMaintenance.find({ car_code: req.query.car_code_up, deleted: 0 }).sort({ added_date: 1 }).exec(function (err, cars_maint) {

              // console.log(cars_log);
              res.render('events/one_car', {
                cars: car,
                oneCar: one_car,
                cars_log,
                cars_maint,
                user_data: check_session[0]
              });
            });
          });
        });
      });
    } else {
      res.redirect('/one_car');
    }
  });
});


// ============== one_car:_id post ============== one_car Get:post ==============
// ============== one_car:_id post ============== one_car Get:post ==============

app.post('/one_car', (req, res) => {

  console.log("one_car Post");


});


// ============== fleet_attendance Get ============== fleet_attendance Get ==============
// ============== fleet_attendance Get ============== fleet_attendance Get ==============

app.get('/fleet_attendance', (req, res) => {

  console.log("fleet_attendance Get");

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;
  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();

      Emp.find({ department: "الحركة", deleted: 0, work_status: 1 }).exec(function (err, driver) {
        AbsenceEvent.find({ department: "الحركة", deleted: 0 }).sort({added_date:-1}).exec(function (err, driver_Absence) {
          const driver_name = Array.from(
            new Map(
              driver
                .filter(d => d.employee_name && d.employee_id)
                .map(d => [d.employee_id, { name: d.employee_name, id: d.employee_id }])
            ).values()
          );



          res.render('events/fleet_attendance', {
            driver_Absence,
            driver_name,
            user_data: check_session[0]
          });
        });
      })
    } else {
      res.redirect('/login');
    }
  });
});


// ============== fleet_attendance post ============== fleet_attendance post ==============
// ============== fleet_attendance post ============== fleet_attendance post ==============

app.post('/fleet_attendance', (req, res) => {

  console.log("fleet_attendance Post");

  let newAbsenceEvent = new AbsenceEvent({

    employee_id: req.body.car_code_up,
    from: req.body.date_up,
    to: req.body.date2_up,
    reson: req.body.resaon_up,
    notes: req.body.notes_up,
    department: "الحركة",

    added_by: req.body.user_name,
    added_date: new Date(),
    deleted: 0,
    deleted_by: "",
    deleted_date: null


  });

  newAbsenceEvent.save()
    .then((result) => {
      console.log("upload done");
      res.redirect('/fleet_attendance');
    })
    .catch((err) => {
      console.log(err);
    })


});

// ============== fleet_attendance_edit post ============== fleet_attendance_edit post ==============
// ============== fleet_attendance_edit post ============== fleet_attendance_edit post ==============

app.post('/fleet_attendance_edit', async (req, res) => {
  console.log("fleet_attendance_edit Post");
  console.log("Incoming request:", req.body); // لمراقبة المدخلات

  const {
    _id_up,
    date_edit_up,
    date2_edit_up,
    resaon_edit_up,
    user_name_up,
    action
  } = req.body;

  try {
    // ======= تحديث السجل =======
    if (action === "update") {
      await AbsenceEvent.findByIdAndUpdate(_id_up, {
        from: date_edit_up,
        to: date2_edit_up,
        reson: resaon_edit_up,
        updated_by: user_name_up,
        updated_date: new Date()
      });
      // console.log(تم تحديث التاريخ + التمام للسجل ذو الـ ID: ${_id_up});
    }

    // ======= حذف السجل (soft delete) =======
    else if (action === "delete") {
      await AbsenceEvent.findByIdAndUpdate(_id_up, {
        deleted: 1,
        deleted_by: user_name_up,
        deleted_date: new Date()
      });
      // console.log(تم تعيين deleted = 1 للسجل ذو الـ ID: ${_id_up});
    }

    return res.redirect("back");

  } catch (err) {
    console.error("خطأ أثناء تعديل أو حذف السجل:", err);
    return res.status(500).send("حدث خطأ أثناء معالجة الطلب");
  }
});


// ============== fleet_data_edit Get ============== fleet_data_edit Get ==============
// ============== fleet_data_edit Get ============== fleet_data_edit Get ==============

app.get('/fleet_data_edit', (req, res) => {

  console.log("fleet_data_edit Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 1) {
      // console.log(check_session);
      var today = new Date();
      DataLists.find({}).exec(function (err, data_Lists) {
        res.render('events/fleet_data_edit', {
          data_Lists,
          user_data: check_session[0]
        });
      })
    } else {
      res.redirect('/login');
    }
  });

});


// ============== fleet_data_edit Post ============== fleet_data_edit Post ==============
// ============== fleet_data_edit Post ============== fleet_data_edit Post ==============

app.post('/fleet_data_edit', (req, res) => {

  console.log("fleet_data_edit Post");
  // console.log(req.body);

  const computerName = os.hostname();
  const type = os.type();
  const dir = os.userInfo().homedir;


  DataLists.find({}).then(result => {
    result.forEach((arrObj) => {

      if (req.body.checkment1 == 1) {

        if ((arrObj.fleet_destinations).includes(req.body.new_destinations)) {
          console.log("الجهة موجود قبل كدا");
        } else {
          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "fleet_destinations": req.body.new_destinations } })
            .then(result => { res.redirect('/fleet_data_edit'); });
        }
      }

      if (req.body.checkment2 == 1) {

        if ((arrObj.fleet_works).includes(req.body.new_work)) {
          console.log("الأعمال موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "fleet_works": req.body.new_work } })
            .then(result => { res.redirect('/fleet_data_edit'); });
        }
      }


      if (req.body.checkment3 == 1) {

        if ((arrObj.fleet_spare_parts).includes(req.body.new_spare_part)) {
          console.log("قطع الغيار موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "fleet_spare_parts": req.body.new_spare_part } })
            .then(result => { res.redirect('/fleet_data_edit'); });
        }
      }

      if (req.body.checkment4 == 1) {

        if ((arrObj.fleet_ops_tybe).includes(req.body.new_ops_tybe)) {
          console.log("النوع موجود قبل كدا");
        } else {

          DataLists.updateOne({ _id: arrObj._id.toString() }, { $push: { "fleet_ops_tybe": req.body.new_ops_tybe } })
            .then(result => { res.redirect('/fleet_data_edit'); });
        }
      }


    })
  })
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




// ============== requirement Get ============== requirement Get ==============
// ============== requirement Get ============== requirement Get ==============

app.get('/requirement', (req, res) => {
  console.log("Requirement Get");

  const user = req.session.user;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {

      Emp.find({ work_status: 1, deleted: 0, employee_title: { $not: /الى/ }, department: 'نقل الاموال', sub_department: "التشغيل" }).exec((err, emp) => {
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



// ============== tash4ela_mohasana Get ============== tash4ela_mohasana Get ==============
// ============== tash4ela_mohasana Get ============== tash4ela_mohasana Get ==============

app.get('/tash4ela_mohasana', (req, res) => {

  console.log("tash4ela_mohasana Get");

  const user = req.session.user;

  // 🗓️ تاريخ بكرة
  const tom = new Date();
  tom.setDate(tom.getDate() + 1);
  const tomStr2 = tom.toISOString().slice(0, 10);

  // 👉 لو مفيش باراميتر date_up → نعمل Redirect باللينك الصحيح
  if (!req.query.date_up) {
    return res.redirect(`/tash4ela_mohasana?date_up=${tomStr2}`);
  }

  const dateUppx = req.query.date_up;
  const dateUppx2 = new Date(dateUppx);
  dateUppx2.setDate(dateUppx2.getDate() + 1);
  const tomdateUppx = dateUppx2.toISOString().slice(0, 10);

  // console.log(dateUppx);
  // console.log(tomdateUppx);

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length == 0) {
      res.redirect('/login');
    } else {


      Emp.find({
        work_status: 1,
        deleted: 0,
        employee_title: { $not: /الى/ },
        department: "نقل الاموال",
        sub_department: "التشغيل",
        comp_branch: "المهندسين"
      }).exec(function (err, emps) {

        EventTash.find({
          tybe: "محصنة",
          car_status:0,
          date: { $gte: dateUppx, $lt: tomdateUppx }
        }).exec((err, mohsanat) => {
          if (err) return console.error(err);

          // console.log(mohsanat);

          // نحول emps ل Map بالـ employee_id -> employee_name
          const empMap = {};
          emps.forEach(emp => {
            // ناخد الاسم الثلاثي فقط
            let nameParts = emp.employee_name.split(" ");
            let thirdName = nameParts.join(" ");
            empMap[emp.employee_id] = thirdName;
          });

          // نبدّل رقم القائد بالاسم
          const result = mohsanat.map(item => {
            return {
              ...item._doc,
              leader: empMap[item.leader] || item.leader // لو مش لاقي الاسم، رجّع الرقم زي ما هو
            };
          });

          // console.log(result);

          Event_transactions.find({

            type: "محصنة",
            status: { $nin: [0, 1, 3] },
            deleted: 0,
            del_date: {
              $gte: dateUppx,
              $lt: tomdateUppx
            }
          }, { to_name: 1, area: 1, bag: 1, cartoon: 1, box: 1, currencies: 1, values: 1, sec_bank: 1, car_num2: 1 }).sort({ area: -1 }).exec(function (err, transaction_data) {

            // console.log(transaction_data);

            res.render('events/tash4ela_mohasana', {
              mohsanat: result,
              transaction_data,
              dateUppx,
              user_data: check_session[0]
            });
          });
        });
      });
    }
  });
});


// ============== tash4ela_mohasana post ============== tash4ela_mohasana post ==============
// ============== tash4ela_mohasana post ============== tash4ela_mohasana post ==============
app.post('/tash4ela_mohasana', async (req, res) => {

  console.log("tash4ela_mohasana Post");

  try {
    const { tableData } = req.body;
    const updates = JSON.parse(tableData);

    console.log(updates);
    // نجهز العمليات للتحديث
    const bulkOps = updates.map(item => ({
      updateOne: {
        filter: { _id: item.id },
        update: {
          $set: {
            leader2: item.leader_name,
            car_num2: item.car_num
          }
        }
      }
    }));

    // تنفيذ التحديث الجماعي
    await Event_transactions.bulkWrite(bulkOps);

    res.redirect('back'); // أو اعمل رندر حسب ما تحب
  } catch (err) {
    console.error(err);
    res.status(500).send('Error updating transactions');
  }
});


// ============== taeen_drivers Get ============== taeen_drivers Get ==============
// ============== taeen_drivers Get ============== taeen_drivers Get ==============

app.get('/taeen_drivers', (req, res, next) => {
  console.log("taeen_drivers Get");

  const user = req.session.user;

  // 🗓️ تاريخ بكرة
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10); // yyyy-mm-dd

  // 👉 لو مفيش باراميتر date_up → نعمل Redirect باللينك الصحيح
  if (!req.query.date_up) {
    return res.redirect(`/taeen_drivers?date_up=${tomorrowStr}`);
  }

  const dateUpp = req.query.date_up;

  EventUserStatus.find({ status: 1, user: "pola" }, (err, check_session) => {
    if (check_session.length === 1) {

      Event_fleet.find({ branch: "المهندسين", deleted: 0 })
        .sort({ car_code: 1 })
        .exec(function (err, cars) {

          EventCarsMaintenance.find({
            deleted: 0,
            in_date: { $lte: dateUpp },
            $or: [
              { out_date: { $gte: dateUpp } },
              { out_date: null }
            ]
          }, { _id: 0, car_code: 1 }).exec(function (err, cars_maint) {
            const codes = cars_maint.map(car => car.car_code);

            CarLock.find({ date: dateUpp }).sort({ car_code: 1 }).exec(function (err, cars_day_raw) {
              AbsenceEvent.find({
                department: "الحركة",
                deleted: 0,
                from: { $lte: dateUpp },
                to: { $gte: dateUpp }
              }).exec(function (err, driver_Absence) {
                if (err) return next(err);

                Emp.find({
                  work_status: 1,
                  deleted: 0,
                  employee_title: RegExp("سائق"),
                  department: 'الحركة',
                  // comp_branch: "المهندسين"
                }).exec(function (err, emps) {
                  if (err) return next(err);

                  // استخراج الاسم الثلاثي
                  const getThreePartName = (fullName) => {
                    if (!fullName || typeof fullName !== 'string') return '';
                    return fullName.trim().split(' ').slice(0, 3).join(' ');
                  };

                  // السائقين الغايبين
                  const absentEmployeeIds = driver_Absence.map(abs => abs.employee_id);

                  const absentDrivers = [];
                  const presentDrivers = [];

                  emps.forEach(emp => {
                    const empId = emp.employee_id;
                    const empName = getThreePartName(emp.employee_name);

                    const driverObj = {
                      employee_id: empId,
                      employee_name: empName
                    };

                    if (absentEmployeeIds.includes(empId)) {
                      absentDrivers.push(driverObj);
                    } else {
                      presentDrivers.push(driverObj);
                    }
                  });

                  const absentIds = new Set(absentDrivers.map(d => d.employee_id));

                  // ❗ تحويل نتائج cars_day لكائنات عادية
                  let cars_day = cars_day_raw.map(c => c.toObject());

                  // إزالة السائقين الغايبين من CarLock
                  cars_day = cars_day.map(car => {
                    let newCar = { ...car };
                    if (absentIds.has(newCar.driver1_code)) newCar.driver1_code = "";
                    if (absentIds.has(newCar.driver2_code)) newCar.driver2_code = "";
                    return newCar;
                  });

                  // استخراج السائقين المعيّنين
                  const assignedDriverIds = new Set();
                  cars_day.forEach(car => {
                    if (car.driver1_code) assignedDriverIds.add(car.driver1_code);
                    if (car.driver2_code) assignedDriverIds.add(car.driver2_code);
                  });

                  // تصفية السائقين المتاحين
                  const filteredPresentDrivers = presentDrivers.filter(
                    driver => !assignedDriverIds.has(driver.employee_id)
                  );

                  // خريطة الكود → الاسم الثلاثي
                  const empIdNameMap = {};
                  emps.forEach(emp => {
                    empIdNameMap[emp.employee_id] = getThreePartName(emp.employee_name);
                  });

                  // دمج بيانات السيارات
                  const mergedCars = cars.map(car => {
                    const lock = cars_day.find(c =>
                      String(c.car_code).trim() === String(car.car_code).trim()
                    );

                    return {
                      car_code: car.car_code,
                      plate_num: car.plate_num,
                      car_type: car.car_type,
                      value: codes.includes(car.car_code) ? 1 : 0,
                      driver1_code: lock?.driver1_code || "",
                      driver2_code: lock?.driver2_code || "",
                      notes: lock?.notes || "",
                      status: lock?.status,
                      department: car.department || ""
                    };
                  });

                  DataLists.find({}, { fleet_ops_tybe: 1, _id: 0 }).exec(function (err, data_List) {
                    const fleetOpsArray = data_List.flatMap(doc => doc.fleet_ops_tybe || []);

                    // console.log(check_session[0].user);
                    EventFilter.findOne({ user: check_session[0].user }).exec(function (err, filter_data) {
                      // console.log(filter_data);
                      // إرسال للعرض


                      res.render('events/taeen_drivers', {
                        user_data: check_session[0],
                        result: mergedCars,
                        absentDrivers,
                        presentDrivers: filteredPresentDrivers,
                        empIdNameMap,
                        fleetOpsArray,
                        dateUpp,
                        filter_data
                      });
                    });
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




// ============== taeen_drivers Post ============== taeen_drivers Post ==============
// ============== taeen_drivers Post ============== taeen_drivers Post ==============

app.post('/taeen_drivers', async (req, res) => {
  const raw = req.body.driverAssignments;
  const date = new Date(req.body.date_up);

  try {
    // ✅ تحديث/إضافة الفلتر
    await EventFilter.updateOne(
      { user: req.body.user_name_up },
      { $set: { taeen_filter: req.body.departmentFilter } },
      { upsert: true }
    );

    // console.log("✅ EventFilter updated:", req.body.user_name_up, req.body.departmentFilter);

    const assignments = JSON.parse(raw);

    for (const item of assignments) {
      const query = {
        car_code: item.car_code,
        date: date
      };

      const update = {
        status: item.status,
        driver1_code: item.driver1_code,
        driver2_code: item.driver2_code,
        date: date,
        notes: item.notes,
        added_by: req.body.user_name_up,
        added_time: new Date(),
      };

      await CarLock.findOneAndUpdate(
        query,
        { $set: update },
        { upsert: true, new: true }
      );
    }

    res.redirect('back');
  } catch (err) {
    console.error("❌ خطأ في البيانات:", err);
    res.status(400).send("خطأ في البيانات");
  }
});


app.post('/taeen_drivers', async (req, res) => {
});

app.get('/taeen_drivers', async (req, res) => {
});



// ============== cars_alarm Post ============== cars_alarm Post ==============
// ============== cars_alarm Post ============== cars_alarm Post ==============


app.get('/cars_alarm', async (req, res) => {
  try {
    // ⿡ نجيب كل العربيات من Event_fleet
    const cars = await Event_fleet.find({ deleted: 0 }, { car_type: 1, _id: 0 });

    // مصفوفة كل الأنواع الموجودة في Event_fleet
    const fleetTypes = cars
      .map(c => c.car_type?.trim())
      .filter(t => t && t !== "");

    // ⿢ نجيب أول Document من DataLists
    let doc = await DataLists.findOne();

    if (!doc) {
      // ⿣ لو مفيش doc اصلاً، نعمل جديد بكل العربيات من Event_fleet
      const carTypesArr = fleetTypes.map(type => ({
        fm_car_type: type,
        fm_car_maint: ""
      }));

      doc = new DataLists({
        carTypes: carTypesArr,
        yellow_alarm: '',
        red_alarm: ''
      });

      await doc.save();
    } else {
      if (!Array.isArray(doc.carTypes)) doc.carTypes = [];

      // ⿤ نضيف الأنواع الجديدة فقط
      for (const type of fleetTypes) {
        const exists = doc.carTypes.find(t => t.fm_car_type === type);
        if (!exists) {
          doc.carTypes.push({ fm_car_type: type, fm_car_maint: "" });
        }
      }

      // ⿥ نشيل الأنواع اللي مش موجودة في Event_fleet
      doc.carTypes = doc.carTypes.filter(t => fleetTypes.includes(t.fm_car_type));

      await doc.save();
    }

    // ⿦ نرسل للـ EJS
    res.render('events/cars_alarm', {
      TypeCar: doc.carTypes,
      yellow_alarm: doc.yellow_alarm ?? '',
      red_alarm: doc.red_alarm ?? ''
    });

  } catch (error) {
    console.error('❌ خطأ:', error);
    res.status(500).send('حدث خطأ أثناء التحديث');
  }
});


// ============== cars_alarm Post ============== cars_alarm Post ==============
// ============== cars_alarm Post ============== cars_alarm Post ==============


app.post('/cars_alarm', async (req, res) => {
  try {
    const { carTypes, yellow_alarm, red_alarm } = req.body;

    // نجيب أول Document من DataLists
    let doc = await DataLists.findOne();
    if (!doc) {
      // لو مفيش doc، نعمل واحد جديد
      doc = new DataLists();
    }

    // نحفظ البيانات في الـ doc
    if (Array.isArray(carTypes)) {
      doc.carTypes = carTypes.map(c => ({
        fm_car_type: c.fm_car_type || "",
        fm_car_maint: c.fm_car_maint || ""
      }));
    }

    doc.yellow_alarm = yellow_alarm || "";
    doc.red_alarm = red_alarm || "";

    // نحفظ في الـ DB
    await doc.save();

    res.json({ success: true, message: "تم الحفظ بنجاح" });
  } catch (error) {
    console.error("❌ خطأ أثناء حفظ البيانات:", error);
    res.status(500).json({ success: false, message: "حدث خطأ أثناء الحفظ" });
  }
});

// ============== ops_report Post ============== ops_report Post ==============
// ============== ops_report Post ============== ops_report Post ==============

app.get('/ops_report', checkAuthenticated, async (req, res) => {
  // const user = req.session.user;
  // EventUserStatus.findOne({ status: 1, user: user.username }, async (err, check_session) => {
  //   if (err) {
  //     console.error(err);
  //     return res.redirect('/error');
  //   }
  //   if (check_session && (check_session.privilege === "creator" || check_session.privilege === "IT-admin" || check_session.privilege === "IT-user")) {

  let { start_date, end_date } = req.query;

  let startDate, endDate;

  if (start_date && end_date) {
    // ✅ استخدم التواريخ المرسلة من المستخدم
    startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0); // بداية اليوم

    endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999); // نهاية اليوم
  } else {
    // ✅ افتراضي: من أول يوم في الشهر لآخر يوم في الشهر الحالي
    const today = new Date();

    // أول يوم في الشهر الحالي
    startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    startDate.setHours(0, 0, 0, 0);

    // آخر يوم في الشهر الحالي
    endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    endDate.setHours(23, 59, 59, 999);
  }

  // ###################### dataTransaction1 ######################
  const dataTransaction1 = await Event_transactions.aggregate(
    [
      {
        $facet: {
          daily: [
            {
              $match: {
                type: 'يومي',
                rec_date: {
                  $gte: new Date(
                    startDate
                  ),
                  $lte: new Date(
                    endDate
                  )
                },
                status: 1,
                deleted: 0
              }
            },
            {
              $project: {
                leader: '$leader1',
                currencies: '$currencies',
                values: {
                  $map: {
                    input: '$values',
                    as: 'v',
                    in: {
                      $convert: {
                        input: '$$v',
                        to: 'double',
                        onError: 0,
                        onNull: 0
                      }
                    }
                  }
                },
                bag: { $ifNull: ['$bag', 0] },
                cartoon: {
                  $ifNull: ['$cartoon', 0]
                },
                box: { $ifNull: ['$box', 0] }
              }
            }
          ],
          secured: [
            {
              $match: {
                type: 'محصنة',
                del_date: {
                  $gte: new Date(
                    startDate
                  ),
                  $lte: new Date(
                    endDate
                  )
                },
                status: 1,
                deleted: 0
              }
            },
            {
              $project: {
                leader: '$leader2',
                currencies: '$currencies',
                values: {
                  $map: {
                    input: '$values',
                    as: 'v',
                    in: {
                      $convert: {
                        input: '$$v',
                        to: 'double',
                        onError: 0,   // لو القيمة فاضية أو مش رقم
                        onNull: 0     // لو القيمة null
                      }
                    }
                  }
                },
                bag: { $ifNull: ['$bag', 0] },
                cartoon: {
                  $ifNull: ['$cartoon', 0]
                },
                box: { $ifNull: ['$box', 0] }
              }
            }
          ]
        }
      },
      {
        $project: {
          all: {
            $concatArrays: ['$daily', '$secured']
          }
        }
      },
      { $unwind: '$all' },
      {
        $group: {
          _id: '$all.leader',
          docs_count: { $sum: 1 },
          all_docs: { $push: '$all' }
        }
      },
      { $unwind: '$all_docs' },
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: [
              '$all_docs',
              { docs_count: '$docs_count' }
            ]
          }
        }
      },
      {
        $addFields: {
          combined: {
            $zip: {
              inputs: ['$currencies', '$values']
            }
          }
        }
      },
      { $unwind: '$combined' },
      {
        $addFields: {
          currency: {
            $arrayElemAt: ['$combined', 0]
          },
          value: { $arrayElemAt: ['$combined', 1] }
        }
      },
      {
        $group: {
          _id: {
            leader: '$leader',
            currency: '$currency'
          },
          total_value: { $sum: '$value' },
          docs_count: { $first: '$docs_count' },
          total_bag: {
            $sum: { $toDouble: '$bag' }
          },
          total_cartoon: {
            $sum: { $toDouble: '$cartoon' }
          },
          total_box: { $sum: { $toDouble: '$box' } }
        }
      },
      {
        $group: {
          _id: '$_id.leader',
          docs_count: { $first: '$docs_count' },
          total_bag: { $sum: '$total_bag' },
          total_cartoon: { $sum: '$total_cartoon' },
          total_box: { $sum: '$total_box' },
          total_egp: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$_id.currency',
                    ['مصري', 'جنيه', 'EGP']
                  ]
                },
                '$total_value',
                0
              ]
            }
          },
          total_usd: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$_id.currency',
                    ['دولار', 'USD']
                  ]
                },
                '$total_value',
                0
              ]
            }
          },
          total_other: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$_id.currency',
                    [
                      'مصري',
                      'جنيه',
                      'EGP',
                      'دولار',
                      'USD'
                    ]
                  ]
                },
                0,
                '$total_value'
              ]
            }
          },
          all_currencies: {
            $push: {
              currency: '$_id.currency',
              value: '$total_value'
            }
          }
        }
      },
      {
        $facet: {
          leaders: [
            { $project: { all_currencies: 0 } }
          ],
          totals: [
            { $unwind: '$all_currencies' },
            {
              $group: {
                _id: '$all_currencies.currency',
                value: {
                  $sum: '$all_currencies.value'
                }
              }
            },
            {
              $group: {
                _id: 'الإجمالي العام',
                currencies_totals: {
                  $push: {
                    currency: '$_id',
                    value: '$value'
                  }
                }
              }
            }
          ]
        }
      },
      {
        $project: {
          result: {
            $concatArrays: [
              '$leaders',
              [
                {
                  _id: 'الإجمالي العام',
                  docs_count: {
                    $sum: '$leaders.docs_count'
                  },
                  total_bag: {
                    $sum: '$leaders.total_bag'
                  },
                  total_cartoon: {
                    $sum: '$leaders.total_cartoon'
                  },
                  total_box: {
                    $sum: '$leaders.total_box'
                  },
                  currencies_totals: {
                    $arrayElemAt: [
                      '$totals.currencies_totals',
                      0
                    ]
                  }
                }
              ]
            ]
          }
        }
      },
      { $unwind: '$result' },
      { $replaceRoot: { newRoot: '$result' } },
      { $sort: { _id: 1 } }
    ],
    { maxTimeMS: 60000, allowDiskUse: true }
  );
  // console.log(dataTransaction1);


  res.render('events/ops_report', {
    data1: JSON.stringify(dataTransaction1),
    // data2: JSON.stringify(dataTransaction2),
    start_date: startDate.toISOString().split("T")[0],
    end_date: endDate.toISOString().split("T")[0],
    // user_data: check_session

  });

  //   } else {
  //     res.redirect('/forbidden');
  //   }
  // });
});

// ============== ops_bank_report Post ============== ops_bank_report Post ==============
// ============== ops_bank_report Post ============== ops_bank_report Post ==============

app.get('/ops_bank_report', checkAuthenticated, async (req, res) => {
  // const user = req.session.user;
  // EventUserStatus.findOne({ status: 1, user: user.username }, async (err, check_session) => {
  //   if (err) {
  //     console.error(err);
  //     return res.redirect('/error');
  //   }
  //   if (check_session && (check_session.privilege === "creator" || check_session.privilege === "IT-admin" || check_session.privilege === "IT-user")) {

  let { start_date, end_date } = req.query;

  let startDate, endDate;

  if (start_date && end_date) {
    // ✅ استخدم التواريخ المرسلة من المستخدم
    startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0); // بداية اليوم

    endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999); // نهاية اليوم
  } else {
    // ✅ افتراضي: من أول يوم في الشهر لآخر يوم في الشهر الحالي
    const today = new Date();

    // أول يوم في الشهر الحالي
    startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    startDate.setHours(0, 0, 0, 0);

    // آخر يوم في الشهر الحالي
    endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    endDate.setHours(23, 59, 59, 999);
  }

  // ###################### dataTransaction1 ######################
  const dataTransaction1 = await Event_transactions.aggregate(
    [
      {
        $facet: {
          daily: [
            {
              $match: {
                type: 'يومي',
                rec_date: { $gte: new Date(startDate), $lte: new Date(endDate) },
                status: 1,
                deleted: 0
              }
            },
            {
              $project: {
                main_bank: '$main_bank',
                currencies: '$currencies',
                values: {
                  $map: {
                    input: '$values',
                    as: 'v',
                    in: {
                      $convert: {
                        input: '$$v',
                        to: 'double',
                        onError: 0,
                        onNull: 0
                      }
                    }
                  }
                },
                bag: { $ifNull: ['$bag', 0] },
                cartoon: { $ifNull: ['$cartoon', 0] },
                box: { $ifNull: ['$box', 0] }
              }
            }
          ],
          secured: [
            {
              $match: {
                type: 'محصنة',
                del_date: { $gte: new Date(startDate), $lte: new Date(endDate) },
                status: 1,
                deleted: 0
              }
            },
            {
              $project: {
                main_bank: '$main_bank',
                currencies: '$currencies',
                values: {
                  $map: {
                    input: '$values',
                    as: 'v',
                    in: {
                      $convert: {
                        input: '$$v',
                        to: 'double',
                        onError: 0,
                        onNull: 0
                      }
                    }
                  }
                },
                bag: { $ifNull: ['$bag', 0] },
                cartoon: { $ifNull: ['$cartoon', 0] },
                box: { $ifNull: ['$box', 0] }
              }
            }
          ]
        }
      },
      {
        $project: {
          all: { $concatArrays: ['$daily', '$secured'] }
        }
      },
      { $unwind: '$all' },
      {
        $group: {
          _id: '$all.main_bank',
          docs_count: { $sum: 1 },
          all_docs: { $push: '$all' }
        }
      },
      { $unwind: '$all_docs' },
      {
        $replaceRoot: {
          newRoot: {
            $mergeObjects: ['$all_docs', { docs_count: '$docs_count' }]
          }
        }
      },
      {
        $addFields: {
          combined: {
            $zip: { inputs: ['$currencies', '$values'] }
          }
        }
      },
      { $unwind: '$combined' },
      {
        $addFields: {
          currency: { $arrayElemAt: ['$combined', 0] },
          value: { $arrayElemAt: ['$combined', 1] }
        }
      },
      {
        $group: {
          _id: {
            main_bank: '$main_bank',
            currency: '$currency'
          },
          total_value: { $sum: '$value' },
          docs_count: { $first: '$docs_count' },
          total_bag: { $sum: { $toDouble: '$bag' } },
          total_cartoon: { $sum: { $toDouble: '$cartoon' } },
          total_box: { $sum: { $toDouble: '$box' } }
        }
      },
      {
        $group: {
          _id: '$_id.main_bank',
          docs_count: { $first: '$docs_count' },
          total_bag: { $sum: '$total_bag' },
          total_cartoon: { $sum: '$total_cartoon' },
          total_box: { $sum: '$total_box' },
          total_egp: {
            $sum: {
              $cond: [
                { $in: ['$_id.currency', ['مصري', 'جنيه', 'EGP']] },
                '$total_value',
                0
              ]
            }
          },
          total_usd: {
            $sum: {
              $cond: [
                { $in: ['$_id.currency', ['دولار', 'USD']] },
                '$total_value',
                0
              ]
            }
          },
          total_other: {
            $sum: {
              $cond: [
                {
                  $in: [
                    '$_id.currency',
                    ['مصري', 'جنيه', 'EGP', 'دولار', 'USD']
                  ]
                },
                0,
                '$total_value'
              ]
            }
          },
          all_currencies: {
            $push: {
              currency: '$_id.currency',
              value: '$total_value'
            }
          }
        }
      },
      {
        $facet: {
          banks: [{ $project: { all_currencies: 0 } }],
          totals: [
            { $unwind: '$all_currencies' },
            {
              $group: {
                _id: '$all_currencies.currency',
                value: { $sum: '$all_currencies.value' }
              }
            },
            {
              $group: {
                _id: 'الإجمالي العام',
                currencies_totals: {
                  $push: { currency: '$_id', value: '$value' }
                }
              }
            }
          ]
        }
      },
      {
        $project: {
          result: {
            $concatArrays: [
              '$banks',
              [
                {
                  _id: 'الإجمالي العام',
                  docs_count: { $sum: '$banks.docs_count' },
                  total_bag: { $sum: '$banks.total_bag' },
                  total_cartoon: { $sum: '$banks.total_cartoon' },
                  total_box: { $sum: '$banks.total_box' },
                  currencies_totals: {
                    $arrayElemAt: ['$totals.currencies_totals', 0]
                  }
                }
              ]
            ]
          }
        }
      },
      { $unwind: '$result' },
      { $replaceRoot: { newRoot: '$result' } },
      { $sort: { _id: 1 } }
    ],
    { maxTimeMS: 60000, allowDiskUse: true }
  );

  // console.log(dataTransaction1);


  res.render('events/ops_bank_report', {
    data1: JSON.stringify(dataTransaction1),
    // data2: JSON.stringify(dataTransaction2),
    start_date: startDate.toISOString().split("T")[0],
    end_date: endDate.toISOString().split("T")[0],
    // user_data: check_session

  });

  //   } else {
  //     res.redirect('/forbidden');
  //   }
  // });
});



// ============== fleet_accident Get ============== fleet_accident Get ==============
// ============== fleet_accident Get ============== fleet_accident Get ==============

app.get('/fleet_accident', async (req, res) => {
  try {
    console.log("fleet_accident Get");

    const check_session = await EventUserStatus.find({ status: 1, user: "pola" });

    if (check_session.length !== 1) {
      return res.redirect('/login');
    }


    // ===============================
    //  GET FLEET CARS (ONLY car_code)
    // ===============================
    const carList = await Event_fleet.find(
      { deleted: 0 },
      { car_code: 1, car_type: 1, licens: 1, branch: 1, department: 1 } // selected fields
    ).sort({ car_code: 1 });


    // empty arrays
    const car_types = [];
    const licensList = [];
    const branches = [];
    const departments = [];

    const clean = str => str?.replace(/[\u200E\u200F\u202A-\u202E]/g, '').trim();

    carList.forEach(car => {
      const car_type = clean(car.car_type);
      const licens = clean(car.licens);
      const branch = clean(car.branch);
      const department = clean(car.department);

      if (car_type && !car_types.includes(car_type)) car_types.push(car_type);
      if (licens && !licensList.includes(licens)) licensList.push(licens);
      if (branch && !branches.includes(branch)) branches.push(branch);
      if (department && !departments.includes(department)) departments.push(department);
    });


    // ===============================
    //  GET EMPLOYEES (الحركة / التشغيل)
    // ===============================
    const empList = await Emp.find(
      {
        deleted: 0,
        department: "الحركة",
        sub_department: "التشغيل"
      },
      { employee_name: 1 }
    ).sort({ employee_name: 1 });


    // ===============================
    //  GET ALL ACCIDENTS
    // ===============================

const accidentList = await Eventaccident.find(
  { deleted: 0 }
).sort({
  finsh_status_color: 1,
  car_code: 1,            // ascending numeric sort
  date_accident: -1
});



    // ===============================
    //  RENDER PAGE WITH ALL DATA
    // ===============================
    return res.render('events/fleet_accident', {
      cars: carList,            // 🚗 car_code only (plus car info)
      empList: empList,         // 👤 الحركة/التشغيل
      accidentList: accidentList, // 💥 all accidents
      car_types,
      licensList,
      departments,
      branches,
      user_data: check_session[0]
    });


  } catch (err) {
    console.error(err);
    return res.status(500).send("Server Error");
  }
});




// ============== fleet_accident Post ============== fleet_accident Post ==============
// ============== fleet_accident Post ============== fleet_accident Post ==============

app.post('/fleet_accident_add', (req, res) => {

  console.log("fleet_accident_add Post");

  if (
    req.body.car_code_up != null &&
    req.body.date_incident != null &&
    req.body.perpetrator != null &&
    req.body.amount_collected != null &&
    req.body.payment_made != null &&
    req.body.notes != null &&
    req.body.user_name != null&&
    req.body.statement != null&&
    req.body.company_account != null

  ) {

    let newAccident = new Eventaccident({
      date_accident: req.body.date_incident,
      car_code: req.body.car_code_up,
      culprit: req.body.perpetrator,
      statement: req.body.statement,
      amount_collected: req.body.amount_collected,
      company_account: req.body.company_account,
      paid: req.body.payment_made,
      notes: req.body.notes,
      finsh_status_color: "0",

      deleted: 0,
      deleted_user: "",
      deleted_date: null, 

      added_by: req.body.user_name,
      added_date: new Date(),

      edited_by: null,
      edited_date: null,
    });

    newAccident.save()
      .then((result) => {
        console.log("Fleet accident added");
        res.redirect('/fleet_accident'); // page after submit
      })
      .catch((err) => {
        console.log("Save error:", err);
      });
  }

});



app.post("/fleet_accident_edit", async (req, res) => {
  console.log("fleet_accident POST");

  try {
    const id = req.body._id_up;
    const deleted_dock = Number(req.body.deleted_dock);
    const user = req.body.user_name;

    if (!id || !user) {
      console.log("Missing ID or Username");
      return res.redirect("/fleet_accident");
    }

    // 🔥 CASE 1 — DELETE
    if (deleted_dock === 1) {
      await Eventaccident.findByIdAndUpdate(id, {
        deleted: 1,
        deleted_user: user,
        deleted_date: new Date(),
      });

      console.log("Accident soft-deleted");
      return res.redirect("/fleet_accident");
    }

    // 🔥 CASE 2 — EDIT (SAVE EXACTLY WHAT FRONTEND SENT)
    if (deleted_dock === 0) {
      const doc = await Eventaccident.findById(id);
      if (!doc) return res.redirect("/fleet_accident");

      // Ensure arrays
      if (!Array.isArray(doc.edited_by)) doc.edited_by = [];
      if (!Array.isArray(doc.edited_date)) doc.edited_date = [];

      doc.edited_by.push(user);
      doc.edited_date.push(new Date());

      // 🔥 SAVE FIELDS EXACTLY AS SENT (NO MATH)
      doc.car_code = req.body.car_code_up_edit;
      doc.date_accident = req.body.date_incident_edit;
      doc.culprit = req.body.perpetrator_edit;
      doc.statement = req.body.statement_edit;

      doc.amount_collected = req.body.amount_collected_edit; // save as-is
      doc.company_account = req.body.company_account_edit;   // save as-is
      doc.paid = req.body.payment_made_edit;                 // save as-is (frontend calculated)

      doc.notes = req.body.notes_edit;

      await doc.save();

      console.log("Accident updated (saved exactly as sent)");
      return res.redirect("/fleet_accident");
    }

    res.redirect("/fleet_accident");

  } catch (err) {
    console.error("Error:", err);
    res.redirect("/fleet_accident");
  }
});


app.post('/fleet_accident/toggle-status/:id', async (req, res) => {
  try {
    const accident = await Eventaccident.findById(req.params.id);
    if (!accident) return res.status(404).send("Not found");

    accident.finsh_status_color = accident.finsh_status_color == 1 ? 0 : 1;
    await accident.save();

    res.json({ success: true, newStatus: accident.finsh_status_color });

  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});


// ============== CarViolations ============== CarViolations ==============
// ============== CarViolations ============== CarViolations ==============

// ============== CarViolations ============== CarViolations ==============
// ============== CarViolations ============== CarViolations ==============

app.get('/car_violations', async (req, res) => {
  try {
    console.log("CarViolations Get");

    // 1️⃣ جلب السائقين مع الـ _id
    const drivers = await Emp.find({
      employee_title: { $regex: "سائق" },
      deleted: 0,
    }).sort({ car_code: 1 });

    // هيكون array من objects { _id, employee_name }
    const driver_name = drivers
      .filter(d => d.employee_name) // فلترة null
      .map(d => ({ id: d._id, name: d.employee_name }));

    // 2️⃣ جلب العربيات مع الـ _id
    const cars = await Event_fleet.find({ deleted: 0 }, { car_code: 1 }).sort({ car_code: 1 });
    // هيكون array من objects { _id, car_code }

    // 3️⃣ جلب جميع المخالفات كما هي
    const violations = await CarViolationsModel.find({
      deleted: { $ne: 1 },
      violation_driver: { $exists: true, $ne: "" }
    }).sort({ date_driver: -1 });

    const violationMap = { "ح": "حزام", "ت": "تليفون" };

    // 4️⃣ تجهيز الصفوف
    const rows = violations.map((v, idx) => ({
      id: idx + 1,
      _id: v._id,
      car_code: v.car_code,
      car_id: v.car_id,          // لو انت مخزن _id العربية هنا
      date_driver: v.date_driver ? new Date(v.date_driver).toLocaleDateString("en-GB") : "",
      driver: v.driver,
      driver_id: v.driver_id,    // لو انت مخزن _id السائق هنا
      violation_driver: violationMap[v.violation_driver] || v.violation_driver,
      amount: v.amount
    }));

    // 5️⃣ إجمالي total
    const totalAmount = rows.reduce((sum, item) => sum + Number(item.amount), 0);
    rows.total = totalAmount;

    const carsViolationsForTable1 = await CarViolationsModel.aggregate([
      // 1️⃣ استبعاد المحذوف
      {
        $match: {
          deleted: 0
        }
      },

      // 2️⃣ تجهيز السنة + تحويل القيم لأرقام
      {
        $addFields: {
          year: { $year: "$date_car" },

          numNum: {
            $toInt: { $ifNull: ["$num", "0"] }
          },

          amountNum: {
            $toDouble: { $ifNull: ["$amount", "0"] }
          },

          // 👈 مستقل تمامًا
          totalBeforeGrievanceNum: {
            $toDouble: { $ifNull: ["$total_before_grievance", "0"] }
          }
        }
      },

      // 3️⃣ تجميع (كود العربية + السنة)
      {
        $group: {
          _id: {
            car_code: "$car_code",
            year: "$year"
          },

          totalViolationsCount: { $sum: "$numNum" },
          totalAmount: { $sum: "$amountNum" },

          // 👈 ملوش علاقة بـ amount
          totalBeforeGrievance: { $sum: "$totalBeforeGrievanceNum" }
        }
      },

      // 4️⃣ إخراج النتيجة
      {
        $project: {
          _id: 0,
          car_code: "$_id.car_code",
          year: "$_id.year",
          totalViolationsCount: 1,
          totalAmount: 1,
          totalBeforeGrievance: 1
        }
      },

      // 5️⃣ ترتيب
      {
        $sort: {
          car_code: 1,
          year: 1
        }
      }
    ]);

    const driversViolationsByCarAndYear = await CarViolationsModel.aggregate([
      {
        $match: {
          $or: [{ deleted: { $exists: false } }, { deleted: 0 }],
          violation_driver: { $nin: [null, ""] }
        }
      },
      {
        $addFields: {
          amountNum: { $toDouble: { $ifNull: ["$amount", 0] } },
          year: { $year: "$date_driver" }
        }
      },
      {
        $group: {
          _id: { car_code: "$car_code", year: "$year" },
          totalAmountDrivers: { $sum: "$amountNum" },
          totalViolationsDrivers: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          car_code: "$_id.car_code",
          year: "$_id.year",
          totalAmountDrivers: 1,
          totalViolationsDrivers: 1
        }
      },
      { $sort: { car_code: 1, year: 1 } }
    ]);

    // دمج النتائج حسب car_code و year
    const mergedResults = carsViolationsForTable1.map(car => {
      const driver = driversViolationsByCarAndYear.find(d => d.car_code === car.car_code && d.year === car.year);
      return {
        car_code: car.car_code,
        year: car.year,
        totalAmountCar: car.totalAmount,
        totalViolationsCar: car.totalViolationsCount,
        totalAmountDrivers: driver ? driver.totalAmountDrivers : 0,
        totalViolationsDrivers: driver ? driver.totalViolationsDrivers : 0,
        totalBeforeGrievance: car.totalBeforeGrievance,
        totalAllAmount: car.totalAmount + (driver ? driver.totalAmountDrivers : 0),
        totalAllViolations: car.totalViolationsCount + (driver ? driver.totalViolationsDrivers : 0)
      };
    });
    // 1️⃣ جلب المخالفات الخاصة بالسائقين
    const driversViolations = await CarViolationsModel.find({
      deleted: { $ne: 1 },
      violation_driver: { $exists: true, $ne: "" }
    });

    // 2️⃣ تجهيز البيانات مع السنة
    const driverViolationsProcessed = driversViolations.map(v => ({
      car_code: v.car_code,
      year: v.date_driver ? new Date(v.date_driver).getFullYear() : null,
      amount: Number(v.amount) || 0
    }));

    // 3️⃣ تجميع حسب car_code و year
    const groupedByCarAndYear = {};
    driverViolationsProcessed.forEach(v => {
      if (!v.car_code || !v.year) return;

      const key = `${v.car_code}_${v.year}`;
      if (!groupedByCarAndYear[key]) {
        groupedByCarAndYear[key] = {
          car_code: v.car_code,
          year: v.year,
          totalAmountDrivers: 0,
          totalViolationsDrivers: 0
        };
      }

      groupedByCarAndYear[key].totalAmountDrivers += v.amount;
      groupedByCarAndYear[key].totalViolationsDrivers += 1;
    });

    // 4️⃣ تحويلها لـ array للفرونت
    const violationsByCarAndYearJSON = Object.values(groupedByCarAndYear);
console.log(violationsByCarAndYearJSON);

    await res.render('events/car_violations', {
      driver_name,
      cars,
      rows,
      mergedResults,
      violationsByCarAndYearJSON // ده للفرونت
    });


  } catch (err) {
    console.error(err);
    res.status(500).send("حدث خطأ أثناء جلب المخالفات");
  }
});

app.post("/car_violations/cars", async (req, res) => {
  try {
    const { year, carCode, violation, value, repeat } = req.body;

    // تحويل لأرقام
    const valueNum = Number(value);
    const repeatNum = Number(repeat);

    // حساب الإجمالي في الباك
    const amountNum = valueNum * repeatNum;

    const now = new Date();

    const dateCar = new Date(
      Number(year),
      now.getMonth(),
      now.getDate() + 1
    );

    const newRecord = await CarViolationsModel.create({
      car_code: carCode,
      date_car: dateCar,
      violation_car: violation,
      type: violation,

      num: String(repeatNum),
      value_violationCar: String(valueNum),
      amount: String(amountNum),
      total_before_grievance:"0",
      added_by: "system",
      deleted: 0
    });

    res.status(201).json({
      message: "تم إضافة المخالفة بنجاح",
      data: newRecord
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "حدث خطأ أثناء حفظ المخالفات",
      error: err
    });
  }
});

app.post('/getCarViolations', async (req, res) => {
  const { year, carCode } = req.body;

  const violations = await CarViolationsModel.find({
    car_code: carCode,
    deleted: 0,

    // مخالفات العربية فقط
    type: { $exists: true, $ne: "" },

    date_car: {
      $gte: new Date(`${year}-01-01`),
      $lte: new Date(`${year}-12-31`)
    }
  }).sort({ date_car: 1 });

  res.json(violations);
});

// تعديل total_before_grievance حسب car_code و year
app.post("/car_violations/edit/totalBeforeGrievance", async (req, res) => {
  try {
    const { car_code, value, year } = req.body;

    // تحويل السنة لرقم
    const yearNum = Number(year);

    // تحديث كل المخالفات اللي كود عربيتها = car_code والسنة متساوية
    const updated = await CarViolationsModel.updateMany(
      {
        car_code,
        date_car: {
          $gte: new Date(`${yearNum}-01-01`),
          $lte: new Date(`${yearNum}-12-31`)
        }
      },
      { total_before_grievance: value }
    );

    res.json({
      success: true,
      data: updated
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "حدث خطأ أثناء التحديث" });
  }
});



app.post("/car_violations/edit/carLayer", async (req, res) => {
  try {
    const {
      id,
      car_code_modal_car,
      violationType_modal_car,
      value_violationCar,
      num,
      date_modal_car
    } = req.body;

    const valueNum = Number(value_violationCar);
    const numNum = Number(num);

    const amountNum = valueNum * numNum;

    const updated = await CarViolationsModel.findByIdAndUpdate(
      id,
      {
        car_code: car_code_modal_car,
        violation_car: violationType_modal_car,
        type: violationType_modal_car,

        value_violationCar: String(valueNum),
        num: String(numNum),
        amount: String(amountNum),

        date_car: date_modal_car
      },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "المخالفة غير موجودة" });
    }

    res.json({
      success: true,
      data: updated
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "حدث خطأ أثناء التحديث" });
  }
});

// حذف منطقي لمخالفة عربيات
app.post("/car_violations/delete/carLayer", async (req, res) => {
  try {
    console.log("CarViolations Car Delete ++", req.body);

    const { id } = req.body; // ناخد _id للمخالفة

    // تحديث المخالفة: deleted = 1
    const updated = await CarViolationsModel.findByIdAndUpdate(
      id,
      { deleted: 1 },
      { new: true } // ارجع الداتا بعد التحديث
    );

    if (!updated) {
      return res.status(404).json({ message: "المخالفة غير موجودة" });
    }

    res.status(200).json({ message: "تم حذف مخالفة العربيات بنجاح", data: updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "حدث خطأ أثناء حذف المخالفة", error });
  }
});


app.post("/car_violations/drivers", async (req, res) => {
  console.log("CarViolations Post");
  try {
    const violations = req.body; // استلام مصفوفة المخالفات

    if (!Array.isArray(violations) || violations.length === 0) {
      return res.status(400).json({ message: "لا توجد مخالفات للحفظ" });
    }

    // ✨ تحويل البيانات لتتناسب مع الـ Schema
    const formattedViolations = violations.map(v => ({
      car_code: v.carCode,               // carCode من الفرونت
      date_driver: v.date,                // تاريخ المخالفة للسائق
      driver: v.driver,                   // اسم السائق
      violation_driver: v.violationName, // اسم المخالفة
      amount: v.value.toString()          // القيمة كـ String
      // الحقول الباقية تترك فارغة أو افتراضياً
    }));

    // حفظ كل المخالفات
    const saved = await CarViolationsModel.insertMany(formattedViolations);

    res.status(201).json({ message: "تم الحفظ بنجاح", data: saved });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "حدث خطأ أثناء الحفظ", error });
  }

});
app.post("/car_violations/edit/driver", async (req, res) => {
  try {
    console.log("CarViolations Driver Post ++", req.body);

    const { id, car_code_modal, driver_name_modal, violationType_modal, in_num_modal, date_modal } = req.body;

    // تحديث المخالفة في الداتا بيز
    const updated = await CarViolationsModel.findByIdAndUpdate(
      id,
      {
        car_code: car_code_modal,
        driver: driver_name_modal,
        violation_driver: violationType_modal,
        amount: in_num_modal,
        date_driver: date_modal
      },
      { new: true } // ترجع الداتا بعد التحديث
    );

    if (!updated) {
      return res.status(404).json({ message: "المخالفة غير موجودة" });
    }

    res.status(200).json({ message: "تم تحديث المخالفة بنجاح", data: updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "حدث خطأ أثناء التحديث", error });
  }
});


// حذف منطقي لمخالفة
app.post("/car_violations/delete/driver", async (req, res) => {
  try {
    console.log("CarViolations Driver Delete ++", req.body);

    const { id } = req.body; // ناخد _id للمخالفة

    // تحديث المخالفة: deleted = 1
    const updated = await CarViolationsModel.findByIdAndUpdate(
      id,
      { deleted: 1 },
      { new: true } // ارجع الداتا بعد التحديث
    );

    if (!updated) {
      return res.status(404).json({ message: "المخالفة غير موجودة" });
    }

    res.status(200).json({ message: "تم حذف المخالفة بنجاح", data: updated });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "حدث خطأ أثناء حذف المخالفة", error });
  }
});

