const { users } = require("../model/init-models");


const getUserProfile = async (req) => {
  try {
    const userId = req?.user?.userId || req?.user?.id;

    if (!userId) {
      const err = new Error('User ID not found in token');
      err.statusCode = 404;
      throw err;
    }

    const user = await users.findByPk(userId);

    if (!user) {
      const err = new Error('User not found in database');
      err.statusCode = 404;
      throw err;
    }

    const userData = user.toJSON();

    const userProfile = {
      id: userData.id,
      first_name: userData.first_name,
      last_name: userData.last_name,
      email: userData.email,
      country_code: userData.country_code,
      phone: userData.phone,
      status: userData.status,
      updated_at: userData.updatedAt ?? userData.updated_at,
    };

    return {
      success: true,
      message: "User profile retrieved successfully",
      data: userProfile
    };
  } catch (error) {
    if (error.name === "SequelizeDatabaseError") {
      const err = new Error(`Database error during get user profile: ${error.message}`);
      err.statusCode = 500;
      throw err;
    }
    throw error;
  }
}

module.exports = {
  getUserProfile,
};
