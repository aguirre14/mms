import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

type AccessOptions = {
  alias?: string;
  startIndex?: number;
  requireWrite?: boolean;
};

export const getRequestUser = (req: AuthRequest) => {
  if (!req.user) {
    throw new AppError('Authentication required', 401);
  }

  return req.user;
};

export const requireAnyRole = (req: AuthRequest, roles: string[]) => {
  const user = getRequestUser(req);

  if (!roles.includes(user.role)) {
    throw new AppError('Insufficient permissions', 403);
  }

  return user;
};

export const buildMatterAccessClause = (
  req: AuthRequest,
  options: AccessOptions = {}
) => {
  const user = getRequestUser(req);
  const alias = options.alias || 'matters';
  const startIndex = options.startIndex || 1;
  const requireWrite = options.requireWrite || false;

  if (user.role === 'admin') {
    return { clause: '', params: [] as string[] };
  }

  if (user.role === 'attorney') {
    return {
      clause: `${alias}.attorney_id = $${startIndex}`,
      params: [user.id],
    };
  }

  if (user.role === 'client') {
    return {
      clause: `${alias}.client_id = $${startIndex}`,
      params: [user.id],
    };
  }

  return {
    clause: `EXISTS (
      SELECT 1
      FROM matter_access ma
      WHERE ma.matter_id = ${alias}.id
        AND ma.user_id = $${startIndex}
        ${requireWrite ? "AND ma.access_level IN ('edit', 'admin')" : ''}
    )`,
    params: [user.id],
  };
};

export const getAccessibleMatterById = async (
  req: AuthRequest,
  matterId: string,
  requireWrite = false
) => {
  const access = buildMatterAccessClause(req, {
    alias: 'm',
    startIndex: 2,
    requireWrite,
  });

  const whereClause = access.clause ? `AND ${access.clause}` : '';
  const result = await query(
    `SELECT m.* FROM matters m WHERE m.id = $1 ${whereClause}`,
    [matterId, ...access.params]
  );

  if (result.rows.length === 0) {
    throw new AppError('Matter not found or access denied', 404);
  }

  return result.rows[0];
};
