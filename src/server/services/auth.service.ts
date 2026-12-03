// Business logic for registration, login and current-user lookup.
import { RegisterDTO, LoginDTO } from "../dto/auth.dto";
import { userRepository } from "../repositories/user.repository";
import { AppError } from "../utils/AppError";
import { signToken } from "../utils/jwt";
import { comparePassword, hashPassword } from "../utils/password";

export const authService = {
    async register(dto: RegisterDTO) {
        const existingUser = await userRepository.findByEmail(dto.email);

        if (existingUser)  throw AppError.conflict("User with this email is registered");

        const passwordHash = await hashPassword(dto.password);
        const user = await userRepository.create({ 
            name: dto.name,
            email: dto.email,
            passwordHash
        });

        return user;
    },

    async login(dto: LoginDTO) {
    const user = await userRepository.findByEmail(dto.email);
    const valid = user
      ? await comparePassword(dto.password, (user as typeof user & { passwordHash: string }).passwordHash)
      : false;
    // same message for unknown email and wrong password
    if (!user || !valid) throw AppError.unauthorized("Invalid email or password");

    const token = await signToken(user);
    return { user: { id: user.id, name: user.name, email: user.email }, token };
  },

  async getCurrentUser(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.unauthorized("User no longer exists");
    return user;
  },

    


}