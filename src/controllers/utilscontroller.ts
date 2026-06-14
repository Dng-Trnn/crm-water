import { Request, Response } from 'express';
import { getLocationByIp } from '../utils/ticketHelper';

export const getMyLocation = async (req: Request, res: Response) => {
    const clientIp =
        (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim() ||
        req.socket.remoteAddress ||
        '';

    const location = await getLocationByIp(clientIp);

    if (location) {
        return res.json(location); // { lat, lng, city }
    }
    return res.status(404).json({ error: 'Không xác định được vị trí từ IP' });
};