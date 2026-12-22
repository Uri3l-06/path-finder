/**
 * Creates common controller methods for a service.
 *
 * @param {Object} service - Service functions for one resource.
 * @returns {Object} Controller methods.
 */
export function makeController(service, idParameter = "id") {
  async function create(request, response, next) {
    try {
      const createdResource = await service.create(request.body);

      return response.status(201).json(createdResource);
    } catch (error) {
      return next(error);
    }
  }

  async function get(request, response, next) {
    try {
      const resource = await service.get(request.params[idParameter]);

      return response.status(200).json(resource);
    } catch (error) {
      return next(error);
    }
  }

  async function update(request, response, next) {
    try {
      const updatedResource = await service.update(
        request.params[idParameter],
        request.body
      );

      return response.status(200).json(updatedResource);
    } catch (error) {
      return next(error);
    }
  }

  async function remove(request, response, next) {
    try {
      await service.remove(request.params[idParameter]);

      return response.status(204).send();
    } catch (error) {
      return next(error);
    }
  }

  return {
    create,
    get,
    update,
    remove
  };
}
