import { Query } from 'mongoose';

class QueryBuilder<T> {
  public modelQuery: Query<T[], T>;
  public query: Record<string, unknown>;

  constructor(modelQuery: Query<T[], T>, query: Record<string, unknown>) {
    this.modelQuery = modelQuery;
    this.query = query;
  }

  search(searchableFields: string[]) {
    const rawSearchTerm = this.query?.searchTerm || this.query?.q || this.query?.search;
    if (rawSearchTerm) {
      const sanitized = String(rawSearchTerm)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (sanitized.length > 0) {
        this.modelQuery = this.modelQuery.find({
          $or: searchableFields.map((field) => ({
            [field]: { $regex: sanitized, $options: 'i' },
          })),
        } as any);
      }
    }
    return this;
  }

  filter() {
    const queryObj: Record<string, any> = { ...this.query };

    const priceFilter: Record<string, number> = {};
    if (queryObj.minPrice !== undefined && queryObj.minPrice !== '') {
      priceFilter.$gte = Number(queryObj.minPrice);
      delete queryObj.minPrice;
    }
    if (queryObj.maxPrice !== undefined && queryObj.maxPrice !== '') {
      priceFilter.$lte = Number(queryObj.maxPrice);
      delete queryObj.maxPrice;
    }
    if (Object.keys(priceFilter).length > 0) {
      queryObj.price = priceFilter;
    }

    const excludeFields = [
      'searchTerm',
      'q',
      'search',
      'sort',
      'limit',
      'page',
      'fields',
      'noCache',
      't',
      '_t',
      'timestamp',
      'dateFrom',
      'dateTo',
      'from',
      'to',
    ];
    excludeFields.forEach((el) => delete queryObj[el]);

    // Remove empty string values
    Object.keys(queryObj).forEach((k) => {
      if (queryObj[k] === '' || queryObj[k] === 'all' || queryObj[k] === undefined) {
        delete queryObj[k];
      }
    });

    this.modelQuery = this.modelQuery.find(queryObj);
    return this;
  }

  sort() {
    const sortParam = this.query?.sort as string | undefined;
    let sortStr = '-createdAt';
    if (sortParam) {
      switch (sortParam) {
        case 'price_asc':
          sortStr = 'price';
          break;
        case 'price_desc':
          sortStr = '-price';
          break;
        case 'newest':
          sortStr = '-createdAt';
          break;
        case 'popular':
          sortStr = '-salesCount -createdAt';
          break;
        case 'name_asc':
          sortStr = 'title';
          break;
        default:
          sortStr = sortParam.split(',').join(' ');
      }
    }
    this.modelQuery = this.modelQuery.sort(sortStr);
    return this;
  }

  paginate() {
    const page = Math.max(1, Number(this.query?.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(this.query?.limit) || 20));
    const skip = (page - 1) * limit;
    this.modelQuery = this.modelQuery.skip(skip).limit(limit);
    return this;
  }

  fields() {
    const fields = (this.query?.fields as string)?.split(',').join(' ') || '-__v';
    this.modelQuery = this.modelQuery.select(fields);
    return this;
  }

  async countTotal() {
    const totalQueries = this.modelQuery.getFilter();
    const total = await this.modelQuery.model.countDocuments(totalQueries);
    const page = Math.max(1, Number(this.query?.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(this.query?.limit) || 20));
    const totalPage = Math.ceil(total / limit);
    return { page, limit, total, totalPage };
  }
}

export default QueryBuilder;
