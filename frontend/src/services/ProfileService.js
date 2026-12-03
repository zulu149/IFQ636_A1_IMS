import axiosInstance from '../axiosConfig';

class ProfileService {
    #http;
    #endpoint = 'api/auth/profile';

    constructor(httpClient) {
        this.#http = httpClient;
    }

    async getProfile() {
        const response = await this.#http.get(this.#endpoint);
        return response.data;
    }

    async updateProfile(profile) {
        const response = await this.#http.put(this.#endpoint, profile);
        return response.data;
    }

    async deleteAccount() {
        await this.#http.delete(this.#endpoint);
    }
}

const profileService = new ProfileService(axiosInstance);
export default profileService;