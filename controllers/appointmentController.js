const mongoose = require("mongoose");
const Appointment = require("../models/Appointment");

const isValidDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

const isFutureOrToday = (value) => {
  const date = new Date(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date >= today;
};

const createAppointment = async (req, res, next) => {
  try {
    const { name, email, date, time, status } = req.body;

    if (!name || !email || !date || !time) {
      return res.status(400).json({ message: "Name, email, date, and time are required" });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({ message: "Please provide a valid date" });
    }

    if (!isFutureOrToday(date)) {
      return res.status(400).json({ message: "Appointment date cannot be in the past" });
    }

    const appointment = await Appointment.create({
      user: req.user.id,
      name,
      email: email.toLowerCase(),
      date,
      time,
      status: status || "pending",
    });

    res.status(201).json({
      message: "Appointment created successfully",
      appointment,
    });
  } catch (error) {
    next(error);
  }
};

const getAppointments = async (req, res, next) => {
  try {
    const query = { user: req.user.id };

    if (req.query.date) {
      if (!isValidDate(req.query.date)) {
        return res.status(400).json({ message: "Please provide a valid filter date" });
      }

      const startOfDay = new Date(req.query.date);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(req.query.date);
      endOfDay.setHours(23, 59, 59, 999);

      query.date = {
        $gte: startOfDay,
        $lte: endOfDay,
      };
    }

    const sortOrder = req.query.sort === "desc" ? -1 : 1;

    const appointments = await Appointment.find(query)
      .sort({ date: sortOrder, time: sortOrder })
      .exec();

    res.status(200).json({
      count: appointments.length,
      appointments,
    });
  } catch (error) {
    next(error);
  }
};

const getAppointmentById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    res.status(200).json({ appointment });
  } catch (error) {
    next(error);
  }
};

const updateAppointment = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const { name, email, date, time, status } = req.body;

    if (name !== undefined) appointment.name = name;
    if (email !== undefined) appointment.email = email.toLowerCase();
    if (date !== undefined) {
      if (!isValidDate(date)) {
        return res.status(400).json({ message: "Please provide a valid date" });
      }

      if (!isFutureOrToday(date)) {
        return res.status(400).json({ message: "Appointment date cannot be in the past" });
      }

      appointment.date = date;
    }
    if (time !== undefined) appointment.time = time;
    if (status !== undefined) appointment.status = status;

    const updatedAppointment = await appointment.save();

    res.status(200).json({
      message: "Appointment updated successfully",
      appointment: updatedAppointment,
    });
  } catch (error) {
    next(error);
  }
};

const deleteAppointment = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    await appointment.deleteOne();

    res.status(200).json({ message: "Appointment deleted successfully" });
  } catch (error) {
    next(error);
  }
};

const getUpcomingAppointments = async (req, res, next) => {
  try {
    const now = new Date();

    const appointments = await Appointment.find({
      user: req.user.id,
      date: { $gt: now },
    })
      .sort({ date: 1, time: 1 })
      .exec();

    res.status(200).json({ count: appointments.length, appointments });
  } catch (error) {
    next(error);
  }
};

const getAvailableSlots = async (req, res, next) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({ message: "Query param `date` is required" });
    }

    if (!isValidDate(date)) {
      return res.status(400).json({ message: "Please provide a valid date in YYYY-MM-DD format" });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // fixed hourly slots from 10:00 to 16:00 (10AM - 5PM window)
    const slots = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

    const booked = await Appointment.find({
      user: req.user.id,
      date: { $gte: startOfDay, $lte: endOfDay },
    }).select("time");

    const bookedTimes = booked.map((a) => (a.time || "").trim());

    const available = slots.filter((s) => !bookedTimes.includes(s));

    res.status(200).json({ date, slots: available });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowed = ["pending", "confirmed", "cancelled"];

    if (!status || !allowed.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${allowed.join(", ")}` });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const appointment = await Appointment.findOne({ _id: id, user: req.user.id });

    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    appointment.status = status;

    const updated = await appointment.save();

    res.status(200).json({ message: "Status updated successfully", appointment: updated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointment,
  deleteAppointment,
  getUpcomingAppointments,
  getAvailableSlots,
  updateAppointmentStatus,
};