const User = require("../Models/User.js");

const HIDDEN_FIELDS = "-password -resetToken -resetTokenExpiry -passwordChangedAt";

// GET PROFILE (the logged-in user only)
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(HIDDEN_FIELDS);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    res.status(200).json({ data: user });
  } catch (error) {
    console.error("Get profile error:", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

// UPDATE PROFILE PUT
exports.updateProfile = async (req, res) => {
  try {
    const {
      vehicleType,
      vehicleName,
      preferredDrivingStyle,
      preferredDrivingCondition,
    } = req.body || {};

    // Only update fields that were actually sent
    const updates = { profileComplete: true };
    if (vehicleType !== undefined) updates.vehicleType = vehicleType;
    if (vehicleName !== undefined) {
      updates.vehicleName = String(vehicleName).trim().slice(0, 60);
    }
    if (preferredDrivingStyle !== undefined) {
      updates.preferredDrivingStyle = preferredDrivingStyle;
    }
    if (preferredDrivingCondition !== undefined) {
      updates.preferredDrivingCondition = preferredDrivingCondition;
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: "after",
      runValidators: true,
    }).select(HIDDEN_FIELDS);

    if (!updated) {
      return res.status(404).json({ message: "User not found." });
    }

    res.status(200).json({
      message: "Profile Updated!",
      data: updated,
    });
  } catch (error) {
    console.error("Update profile error:", error.message);
    res.status(400).json({ message: "Could not update profile. Check your values." });
  }
};